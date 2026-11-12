"""Persistent review queue and atomic application of the owner's take selections."""
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile
import time

import phonemes as P
import engine as E
from engine import sha, to_mp3
from review_files import atomic_json, commit_files, recover
from letter_takes import comparison_fingerprint, picked_spelling_of, take_file
from letter_listen import listen_page, listen_rows, shipped_path

MP3_KBPS = {'sounds': E.KBPS_SOUNDS, 'keywords': E.KBPS, 'words': E.KBPS, 'sentences': E.KBPS}

def parse_picks(text):
    """Parse group/name=take|WAV_SHA256, retaining the digest for selection validation."""
    out = []
    for item in filter(None, (x.strip() for x in text.split(','))):
        cid, _, kind = item.partition('=')
        group, _, name = cid.strip().partition('/')
        if group not in MP3_KBPS or not name or not kind.strip():
            raise ValueError('copy the whole selection box from listen.html, not %r' % item)
        out.append((group, name, kind.strip()))
    return out


def parse_box(text):
    """The box at the bottom of listen.html -> (picks, clips to keep as they are, clips where none sound right)."""
    picks, keep, none = [], [], []
    for line in text.splitlines():
        line = line.strip()
        ids = [x.strip() for x in line.partition(':')[2].split(',') if x.strip()]
        if line.startswith('Keep the live clip:'):
            keep += ids
        elif line.startswith('None sound right:'):
            none += ids
        elif line and not line.startswith('No new takes picked'):
            picks += parse_picks(line)
    return picks, keep, none


def load_manifest(vdir):
    recover(vdir)
    mpath = os.path.join(vdir, 'manifest.json')
    if not os.path.exists(mpath):
        sys.exit('No run in %s. Make the clips first.' % vdir)
    with open(mpath, encoding='utf-8') as f:
        return mpath, json.load(f)


def earlier_run(mpath):
    """What a run keeps from the last run into the same folder: its clips (a run with --only or --names
    replaces just its own), the clips still waiting for the owner's ear, and the takes the owner turned
    down, so a remake never offers them again."""
    recover(os.path.dirname(mpath))
    old = {}
    if os.path.exists(mpath):
        with open(mpath, encoding='utf-8') as f:
            old = json.load(f)
    earlier = {c['id']: c for c in old.get('clips', [])}
    hear = old.get('to_hear')
    if hear is None:  # a run folder from before the listen list: its letter sounds and flagged clips
        hear = [c['id'] for c in listen_rows(list(earlier.values()))]
    return earlier, hear, old.get('rejected', {})


def write_listen(vdir, voice, manifest):
    """listen.html: every clip still waiting for the owner's ear (manifest['to_hear']), across runs. Records
    which takes it shows (manifest['on_page']), so takes the owner rejects never come back."""
    by_id = {c['id']: c for c in manifest['clips']}
    waiting = [by_id[i] for i in manifest.get('to_hear', []) if i in by_id]
    page, manifest['on_page'] = listen_page(waiting, vdir, voice, every=True, rejected=manifest.get('rejected'))
    tdir = os.path.join(os.path.dirname(vdir), 'takes', voice)
    manifest['on_page_sha256'] = {
        cid: {kind: sha(take_file(tdir, *cid.split('/'), kind)) for kind in kinds}
        for cid, kinds in manifest['on_page'].items()}
    path = os.path.join(vdir, 'listen.html')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(page)
    atomic_json(os.path.join(vdir, 'manifest.json'), manifest)
    return path, len(waiting)


def ship_picks(out, voice, text):
    """--pick: takes the whole box from listen.html. Each picked take replaces the run's choice, as the
    exact file the owner heard (WAV master and MP3), and the PICKED lines that make later runs choose the
    same take are printed. Picked and kept clips leave the listen page; clips where none sound right stay."""
    vdir, tdir = os.path.join(out, voice), os.path.join(out, 'takes', voice)
    _, manifest = load_manifest(vdir)
    picks, keep, none = parse_box(text)
    keep = validate_responses(vdir, voice, keep, manifest)
    none = validate_responses(vdir, voice, none, manifest)
    by_id = {c['id']: c for c in manifest['clips']}
    sources = []
    for group, name, selection in picks:
        kind, bound, reviewed = selection.rpartition('|')
        if not bound or not re.fullmatch('[0-9a-f]{64}', reviewed):
            sys.exit('This selection has no audio digest. Rebuild the page with --listen and choose again.')
        cid = group + '/' + name
        src = take_file(tdir, group, name, kind)
        if not os.path.exists(src):
            sys.exit('No take %r for %s (%s). Make the clip in this run folder first.' % (kind, cid, src))
        if reviewed != sha(src):
            sys.exit('Take %s=%s is not the unchanged take from the listen page. Rebuild it with --listen and choose again.'
                     % (cid, kind))
        sources.append((group, name, kind, src, reviewed))
    if len({g + '/' + n for g, n, _, _, _ in sources}) != len(sources):
        raise ValueError('Choose one take per clip.')
    picks = [(g, n, kind) for g, n, kind, _, _ in sources]
    lines, replacements = [], []
    staging = tempfile.TemporaryDirectory(prefix='.picks-', dir=vdir)
    try:
        for group, name, kind, src, reviewed in sources:
            cid = group + '/' + name
            wav = os.path.join(staging.name, group, name + '.wav')
            os.makedirs(os.path.dirname(wav), exist_ok=True)
            shutil.copyfile(src, wav)
            if sha(wav) != reviewed:
                sys.exit('The take changed while applying picks. Rebuild with --listen and choose again.')
            mp3 = wav[:-4] + '.mp3'
            mp3_sha = to_mp3(wav, mp3, MP3_KBPS[group])
            entry = by_id.get(cid)
            if entry is None:
                entry = by_id[cid] = {'id': cid, 'group': group, 'name': name, 'takes': []}
                manifest['clips'].append(entry)
            info = next((t for t in entry.get('takes', []) if t['kind'] == kind), {})
            import soundfile as sf
            entry.update(take=kind, status='picked', picked=time.strftime('%Y-%m-%d'), reasons=info.get('reasons', []),
                         sha256=sha(wav), duration_s=round(sf.info(wav).duration, 3), mp3_sha256=mp3_sha)
            if group == 'sounds' and name not in P.WHOLE_VOWELS:
                entry['kokoro'] = kind
            replacements.extend((path, os.path.join(vdir, group, os.path.basename(path))) for path in (wav, mp3))
            lines.append('    %r: %r,' % (cid, kind))
        apply_answers(manifest, picks, keep, none)
        commit_files(vdir, replacements, manifest)
    finally:
        staging.cleanup()
    path, n = write_listen(vdir, voice, manifest)
    if lines:
        print('\nAdd these to PICKED in phonemes.py, each with a short comment saying why:\n' + '\n'.join(lines))
        print('Then copy the MP3s into the lab (see the voice skill or README).')
        if any(g == 'words' and picked_spelling_of(n, k) for g, n, k in picks):
            print('A word was picked written another way: remake its sentence (--only sentences --names <word>) '
                  'after adding the PICKED line.')
    if keep:
        print('Kept as they are: %s' % ', '.join(keep))
    if none:
        print('None sound right: %s. The next page shows takes they haven\'t heard; if every way was turned '
              'down, change how the sound is made instead (see the voice skill).' % ', '.join(none))
    print('%d clips still to hear: %s' % (n, path))


def apply_answers(manifest, picks, keep, none):
    done = {g + '/' + n for g, n, _ in picks} | set(keep)
    manifest['to_hear'] = [i for i in manifest.get('to_hear', []) if i not in done]
    rejected = manifest.setdefault('rejected', {})
    for cid in none:
        rejected[cid] = list(dict.fromkeys(rejected.get(cid, []) + manifest.get('on_page', {}).get(cid, [])))


def checkpoint(files, manifest, earlier, hear, every=False):
    now = {c['id'] for c in manifest['clips']}
    manifest['to_hear'] = list(dict.fromkeys(hear + [c['id'] for c in listen_rows(manifest['clips'], every)]))
    merged = dict(manifest, clips=[c for i, c in earlier.items() if i not in now] + manifest['clips'])
    files.checkpoint(merged)
    return merged


def preserve_choice(files, earlier, group, name, exploratory):
    """Snapshot the previous run choice before an exploratory remake can replace it."""
    cid = group + '/' + name
    previous = earlier.get(cid, {})
    if not exploratory:
        return previous.get('previous_choice')
    wav = os.path.join(files.vdir, group, name + '.wav')
    if not os.path.exists(wav):
        return previous.get('previous_choice')
    digest = sha(wav)
    mp3 = wav[:-4] + '.mp3'
    mp3_digest = sha(mp3) if os.path.exists(mp3) else None
    identity = hashlib.sha256(json.dumps({'entry': previous, 'mp3_sha256': mp3_digest},
                                       sort_keys=True).encode('utf-8')).hexdigest()
    relative = os.path.join('previous', group, name + '__' + digest + '__' + identity)
    staged_wav = files.path(relative + '.wav')
    os.makedirs(os.path.dirname(staged_wav), exist_ok=True)
    shutil.copyfile(wav, staged_wav)
    snapshot = {'path': relative + '.wav', 'sha256': digest, 'take': previous.get('take'),
                'source': 'previous run choice', 'recorded_sha256': previous.get('sha256')}
    if mp3_digest:
        shutil.copyfile(mp3, files.path(relative + '.mp3'))
        snapshot['mp3_sha256'] = mp3_digest
    atomic_json(files.path(relative + '.json'), {'source': snapshot, 'entry': previous})
    return snapshot


def validate_responses(vdir, voice, answers, manifest):
    ids = []
    tdir = os.path.join(os.path.dirname(vdir), 'takes', voice)
    for answer in answers:
        cid, bound, digest = answer.rpartition('|')
        if not bound or not re.fullmatch('[0-9a-f]{64}', digest):
            sys.exit('This answer has no comparison digest. Rebuild with --listen and choose again.')
        if cid not in manifest.get('on_page', {}):
            sys.exit('This comparison is no longer on the page. Rebuild with --listen and choose again.')
        group, name = cid.split('/')
        shown = {}
        for kind in manifest['on_page'][cid]:
            src = take_file(tdir, group, name, kind)
            shown[kind] = sha(src) if os.path.exists(src) else None
        live = shipped_path(group, name)
        current = comparison_fingerprint(cid, shown, sha(live) if live else None)
        if current != digest:
            sys.exit('This comparison changed. Rebuild with --listen and choose again.')
        ids.append(cid)
    return ids
