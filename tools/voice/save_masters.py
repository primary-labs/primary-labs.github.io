#!/usr/bin/env python3
"""Primary Labs · keep the WAV masters of the clips a lab ships.

    python save_masters.py letter-chains|monster-math|story-puzzles|sound-boxes|sentence-builder [--run DIR] [--voice af_heart]

Run it after copying a run's clips into the lab. Every shipped clip needs a WAV and a byte-matching
run MP3; an incomplete backup stops with its gaps. It zips the matching WAV masters, with the run's manifest.json, into
~/Documents/Primary Labs audio/masters/<lab>-<date>.zip. Each zip holds what shipped that day.

Run folders are reused, so the next run overwrites them. Letter sounds never come out the same twice,
so these WAVs are the only way back to the exact audio. The phrase labs (Monster Math, Story Puzzles,
Sound Boxes, Sentence Builder) come out the same each time with the same versions, but their masters
are kept the same way.
"""
import argparse
import json
import os
import sys
import time
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from engine import MASTERS, run_dir, sha  # noqa: E402
from review_files import recover  # noqa: E402

# lab -> (folder under labs/, [(name in the zip, WAV folder in the run, MP3 folder in the run, lab folder)])
LABS = {
    'letter-chains': ('letter-chaining', [(g, g, g, g) for g in ('sounds', 'keywords', 'words', 'sentences')]),
    'monster-math': ('monster-math', [('phrases', 'wav', 'phrases', 'phrases')]),
    'story-puzzles': ('story-puzzles', [('phrases', 'wav', 'phrases', 'phrases')]),
    # Only the directions: Sound Boxes' letter sounds and words are Letter Chains' clips.
    'sound-boxes': ('sound-boxes', [('phrases', 'wav', 'phrases', 'phrases')]),
    'sentence-builder': ('sentence-builder', [('phrases', 'wav', 'phrases', 'phrases')]),
}


class IncompleteMasters(ValueError):
    def __init__(self, gaps):
        self.gaps = gaps
        super().__init__('Master backup is incomplete:\n' + '\n'.join('  ' + gap for gap in gaps))


def shipped_masters(lab, vdir):
    """Require a matching run MP3 and WAV for every shipped clip in the owned groups."""
    recover(vdir)
    folder, groups = LABS[lab]
    audio = os.path.join(REPO, 'labs', folder, 'assets', 'audio')
    manifest = os.path.join(vdir, 'manifest.json')
    if os.path.exists(manifest):
        with open(manifest, encoding='utf-8') as f:
            entries = {c['id']: c for c in json.load(f).get('clips', [])}
    else:
        entries = {}
    out, gaps = [], []
    for name, wav_dir, mp3_dir, lab_dir in groups:
        shipped_dir = os.path.join(audio, lab_dir)
        for f in sorted(os.listdir(shipped_dir)):
            if not f.endswith('.mp3'):
                continue
            mine = os.path.join(vdir, mp3_dir, f)
            theirs = os.path.join(shipped_dir, f)
            wav = os.path.join(vdir, wav_dir, f[:-4] + '.wav')
            cid = name + '/' + f[:-4]
            if not os.path.exists(mine):
                gaps.append(cid + ': run MP3 missing')
            elif sha(mine) != sha(theirs):
                gaps.append(cid + ': run MP3 differs from shipped clip')
            elif not os.path.exists(wav):
                gaps.append(cid + ': WAV master missing')
            else:
                entry = entries.get(cid if lab == 'letter-chains' else f[:-4], {})
                digest = entry.get('sha256_wav') or entry.get('sha256')
                mp3_digest = entry.get('sha256_mp3') or entry.get('mp3_sha256')
                if lab != 'letter-chains' and not mp3_digest:
                    gaps.append(cid + ': manifest has no MP3 digest')
                elif mp3_digest and mp3_digest != sha(mine):
                    gaps.append(cid + ': run MP3 differs from its manifest digest')
                elif not digest:
                    gaps.append(cid + ': manifest has no WAV digest')
                elif sha(wav) != digest:
                    gaps.append(cid + ': WAV differs from its recorded master')
                else:
                    out.append(('%s/%s.wav' % (name, f[:-4]), wav))
    if gaps:
        raise IncompleteMasters(gaps)
    return out


def zip_path(lab, day, folder=MASTERS):
    path = os.path.join(folder, '%s-%s.zip' % (lab, day))
    n = 2
    while os.path.exists(path):
        path = os.path.join(folder, '%s-%s-%d.zip' % (lab, day, n))
        n += 1
    return path


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('lab', choices=sorted(LABS))
    ap.add_argument('--run', help='run folder (default: ~/Documents/Primary Labs audio/runs/<lab>)')
    ap.add_argument('--voice', default='af_heart')
    args = ap.parse_args()
    vdir = os.path.join(args.run or run_dir(args.lab), args.voice)
    try:
        clips = shipped_masters(args.lab, vdir)
    except IncompleteMasters as e:
        sys.exit(str(e))
    if not clips:
        sys.exit('Nothing in %s matches what the lab ships. Copy the clips into the lab first.' % vdir)
    os.makedirs(MASTERS, exist_ok=True)
    path = zip_path(args.lab, time.strftime('%Y-%m-%d'))
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        for arc, wav in clips:
            z.write(wav, arc)
        manifest = os.path.join(vdir, 'manifest.json')
        if os.path.exists(manifest):
            z.write(manifest, 'manifest.json')
            with open(manifest, encoding='utf-8') as f:
                entries = json.load(f).get('clips', [])
            legacy = [c['id'] for c in entries if c['id'] + '.wav' in {arc for arc, _ in clips}
                      and not (c.get('sha256_mp3') or c.get('mp3_sha256'))]
            z.writestr('archive-info.json', json.dumps({
                'legacy_mp3_digest_missing': legacy,
                'limit': 'For these legacy Letter Chains records, WAV hashes and current run/shipped MP3 equality '
                         'were checked, but the manifest does not link the MP3 to the original encoding.'}, indent=1))
            if legacy:
                print('%d legacy Letter Chains records have no original MP3 digest; see archive-info.json.' % len(legacy))
    print('Saved %d masters to %s (%.1f MB)' % (len(clips), path, os.path.getsize(path) / 1e6))


if __name__ == '__main__':
    main()
