"""Local comparison page for the owner to choose letter and word takes."""
import html
import os
import shutil
import urllib.parse

import phonemes as P
from engine import sha
from letter_takes import alt_label, comparison_fingerprint, hold_of, parse_src, src_options, take_file

LAB = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), 'labs', 'letter-chaining')

def shipped_path(group, name):
    """The lab's clip for group/name (MP3, or a WAV from before the lab shipped MP3), or None."""
    for ext in ('.mp3', '.wav'):
        path = os.path.join(LAB, 'assets', 'audio', group, name + ext)
        if os.path.exists(path):
            return path
    return None


LISTEN_STYLE = """
body{font:17px/1.45 -apple-system,system-ui,sans-serif;background:#FFF8EC;color:#1F2A44;max-width:900px;margin:28px auto;padding:0 16px}
h1{font-size:26px;margin:0 0 4px} h2{font-size:20px;margin:26px 0 6px} p{margin:6px 0 12px}
.clip{background:#fff;border:2px solid #EFE3CC;border-radius:14px;padding:12px 14px;margin:10px 0}
.clip.chosen{border-color:#2BA84A} .clip h3{margin:0 0 2px;font-size:19px} .note{color:#5A6480;font-size:15px}
.take{display:flex;gap:10px;align-items:center;padding:4px 0;border-top:1px solid #F3EBDD}
.take label{flex:1} .why{color:#5A6480;font-size:14px} .ok{color:#2BA84A} .flag{color:#B5432B}
button{font:inherit;font-size:15px;padding:4px 12px;border-radius:999px;border:2px solid #1F2A44;background:#FFC93C;cursor:pointer}
textarea{width:100%;height:80px;font:15px ui-monospace,monospace;border-radius:10px;padding:8px}
"""

LISTEN_SCRIPT = """
var cur = null;
document.querySelectorAll('button[data-src]').forEach(function (b) {
  b.addEventListener('click', function () { if (cur) cur.pause(); cur = new Audio(b.dataset.src); cur.play(); });
});
function update() {
  var picks = [], kept = [], none = [];
  document.querySelectorAll('.clip').forEach(function (c) {
    var v = c.querySelector('input:checked');
    c.classList.toggle('chosen', !!v);
    if (!v) return;
    if (v.value.indexOf('!keep|') === 0) kept.push(c.dataset.id + '|' + v.value.slice(6));
    else if (v.value.indexOf('!none|') === 0) none.push(c.dataset.id + '|' + v.value.slice(6));
    else picks.push(c.dataset.id + '=' + v.value);
  });
  document.getElementById('out').value = (picks.length ? picks.join(', ') : 'No new takes picked.') +
    (kept.length ? '\\nKeep the live clip: ' + kept.join(', ') : '') +
    (none.length ? '\\nNone sound right: ' + none.join(', ') : '');
}
document.addEventListener('change', update);
"""


def listen_rows(made, every=False):
    """The clips worth a listen from one run: every letter sound and every flagged word or keyword, or
    (every=True, a run with --names) every clip it made."""
    rows = [c for c in made if c.get('group') == 'sounds' and not c['id'].endswith('-long')]
    rows += [c for c in made if c.get('group') in ('words', 'keywords') and (every or c.get('status') != 'pass')]
    return rows


def ranked_takes(entry):
    """A clip's takes with audio, best first: fewest problems, then the best score."""
    takes = [t for t in entry.get('takes', []) if t.get('score') is not None]
    return sorted(takes, key=lambda t: (len(t['reasons']), -t['score']))


CONSONANTS = set('bdfhjklmnpstvwzðŋɡɹʃʒθʤʧ')
LISTEN_TAKES = 4  # takes per clip on listen.html: a person listens to a handful, not hundreds
SOUND_KIND = {s['id']: s['kind'] for s in P.SOUNDS}
WORD_HOW = {'iso': 'said alone', 'dot': 'with a full stop', 'excl': 'with "!"', 'dot_slow': 'a little slower',
            'dot_fast': 'a little faster', 'carrier': 'cut from "The word is ..."', 'pause': 'cut from "The word is. ..."'}


def take_how(group, name, kind):
    """How a take was made, in plain words, so the listen page can put the best of each way side by side.
    For words and whole vowels the way is the spelling; for cut sounds, how the source was said."""
    if group != 'sounds' or name in P.WHOLE_VOWELS:
        alt = kind.partition('_')[0]
        if not alt.isascii() or ':' in alt:  # phonemes.WHOLE_MORE or WORD_MORE: written another way
            return 'written as %s' % alt
        return 'written as usual'
    ps, speed = parse_src(kind)
    if hold_of(kind):
        way = 'held by Kokoro'
    elif not CONSONANTS & set(ps):
        way = 'said on its own'
    else:
        way = 'from a slowed word' if speed < 0.95 else 'from a word at normal speed'
    o = src_options(kind)
    if 'trace_ms' in o and SOUND_KIND.get(name) == 'nasal':
        way += ', with %d ms of the vowel before' % o['trace_ms']
    elif 'trace_ms' in o:
        way += ', cut %d ms later' % o['trace_ms']
    if 'target_ms' in o:
        way += ', as long as Kokoro said it' if o['target_ms'] == 0 else ', %d ms long' % o['target_ms']
    if 'boost_db' in o:
        way += ', more hiss (+%d dB)' % o['boost_db']
    return way


def take_label(group, name, kind):
    """What the listen page shows for a take: how it was made, then which take."""
    how = take_how(group, name, kind)
    if group != 'sounds' or name in P.WHOLE_VOWELS:
        base = kind.replace('_trim', '').rstrip('0123456789') if how == 'written as usual' else kind.partition('_')[2].replace('_trim', '').rstrip('0123456789')
        return '%s, %s (%s)' % (how, WORD_HOW.get(base, base), kind)
    return '%s: %s' % (how, kind)


def pick_for_owner(c, vdir, voice, rejected=()):
    """The few takes of one clip worth the owner's time, best first: the best take of each way it was made,
    at most LISTEN_TAKES, never one they already rejected. Machines can make hundreds of takes; a person
    listens to a handful. [(kind, label, path relative to vdir, why)]"""
    rel_takes = os.path.join(vdir, '..', 'takes', voice)
    out, ways, spare = [], set(), []
    for t in ranked_takes(c):
        if t['kind'] in rejected:
            continue
        f = os.path.relpath(take_file(rel_takes, c['group'], c['name'], t['kind']), vdir)
        if not os.path.exists(os.path.normpath(os.path.join(vdir, f))):
            continue
        how = take_how(c['group'], c['name'], t['kind'])
        why = ('<span class="flag">%s</span>' % html.escape('; '.join(t['reasons']))) if t['reasons'] else '<span class="ok">checks pass</span>'
        if t.get('heard'):
            why += ' · heard /%s/' % html.escape(t['heard'])
        item = (t['kind'], take_label(c['group'], c['name'], t['kind']), f, why)
        (spare if how in ways else out).append(item)
        ways.add(how)
    return (out + spare)[:LISTEN_TAKES]  # fewer ways than slots: the next best of any way


def listen_page(made, vdir, voice, every=False, rejected=None):
    """A plain local page (not part of the site) for picking takes by ear: for each clip, the lab's live
    clip and a few takes (pick_for_owner); picking builds a line to copy back for --pick. Returns the page
    and {clip id: [take kinds shown]}, so takes the owner rejects never come back."""
    rejected = rejected or {}
    blocks, shown = [], {}

    def row(cid, value, label, src, why):
        return ('<div class="take"><button data-src="%s">▶ Play</button><label><input type="radio" name="%s" value="%s"> %s'
                ' <span class="why">%s</span></label></div>' % (html.escape(urllib.parse.quote(src)), html.escape(cid),
                                                               html.escape(value), html.escape(label), why))

    for c in listen_rows(made, every):
        group, name, cid = c['group'], c['name'], c['id']
        live = shipped_path(group, name)
        takes = pick_for_owner(c, vdir, voice, set(rejected.get(cid, [])))
        if not takes and not live:
            continue
        shown[cid] = [k for k, _, _, _ in takes]
        digests = {kind: sha(os.path.normpath(os.path.join(vdir, f))) for kind, _, f, _ in takes}
        context = comparison_fingerprint(cid, digests, sha(live) if live else None)
        rows = ''
        if live:
            dst = os.path.join(vdir, 'live', group, os.path.basename(live))
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copyfile(live, dst)
            rows += row(cid, '!keep|' + context, 'Live clip (what the lab plays now)', 'live/%s/%s' % (group, os.path.basename(live)), '')
        previous = c.get('previous_choice')
        if previous and (not live or previous.get('mp3_sha256') != sha(live)):
            path = os.path.join(vdir, previous['path'])
            if os.path.exists(path) and sha(path) == previous['sha256']:
                label = 'Previous run choice' + (' (' + previous['take'] + ')' if previous.get('take') else '')
                if previous.get('recorded_sha256') != previous['sha256']:
                    label += ' (the old run record does not match these bytes)'
                rows += ('<div class="take"><button data-src="%s">▶ Play</button><span>%s</span></div>' %
                         (html.escape(urllib.parse.quote(previous['path'])), html.escape(label)))
        for kind, label, f, why in takes:
            value = kind + '|' + digests[kind]
            rows += row(cid, value, label + (' · the run\'s choice' if kind == c.get('take') else ''), f, why)
        if not takes:
            rows += '<p class="note">No takes left that you haven\'t heard: the way it is made needs to change.</p>'
        rows += ('<div class="take"><label><input type="radio" name="%s" value="!none|%s"> None of these sound right</label></div>'
                 % (html.escape(cid), context))
        note = ((c.get('text') or '') + ' ' + (c.get('target') or '')).strip()
        blocks.append('<div class="clip" data-id="%s"><h3>%s</h3><div class="note">%s · the run says: %s</div>%s</div>' % (
            html.escape(cid), html.escape(cid), html.escape(note),
            html.escape('; '.join(c.get('reasons', [])) or 'checks pass'), rows))
    body = '\n'.join(blocks) or '<p>Nothing to hear.</p>'
    page = ('<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Letter Chains: pick by ear</title>'
            '<style>%s</style>\n<h1>Letter Chains: pick by ear</h1>\n'
            '<p>For each clip: the live clip, the previous run choice when different, then up to %d new takes, each made a different way, best first by the '
            'checks. Pick the one that sounds right, keep the live clip, or say none are right (you\'ll get '
            'different ones next time). Then copy the box at the bottom back to the person making the clips. Nothing is saved or sent.</p>\n'
            '%s\n<h2>Copy this back</h2>\n<textarea id="out" readonly>Nothing picked yet.</textarea>\n'
            '<script>%s</script></html>\n' % (LISTEN_STYLE, LISTEN_TAKES, body, LISTEN_SCRIPT))
    return page, shown
