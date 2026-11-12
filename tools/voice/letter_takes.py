"""Take identities and faithful versus exploratory generation plans."""
import hashlib
import json
import os
import re

import phonemes as P

OPTION = {'~': 'trace_ms', '=': 'target_ms', '^': 'boost_db'}

# Distinct source symbols need distinct spellings so takes cannot overwrite one file.
TAG = {'@': '_x', '#': '_s', '~': '_t', '+': '_h', 'ː': '_l', '=': '_len', '^': '_b', 'æ': 'ae', 'ɑ': 'aa', 'ɪ': 'ih', 'ʌ': 'uh', 'ɛ': 'eh', 'ɔ': 'aw', 'ə': 'ax',
       'ɜ': 'er', 'ɚ': 'er', 'ɡ': 'g', 'ʃ': 'sh', 'θ': 'th', 'ð': 'dh', 'ŋ': 'ng', 'ɹ': 'r', 'ʧ': 'ch', 'ʤ': 'j',
       'ʔ': 'q', 'A': 'ei', 'I': 'ai', 'O': 'ou', 'W': 'au', 'Y': 'oi'}


def src_core(src):
    """The source without its cut options: what Kokoro says ('vˈæn+v10#2=200' -> 'vˈæn+v10#2')."""
    return re.split(r'[~=^]', src)[0]


def src_options(src):
    """{'trace_ms': 50, ...} from a source's cut options."""
    return {OPTION[k]: int(v) for k, v in re.findall(r'([~=^])(\d+)', src)}


def parse_src(src):
    """'ps+cN@speed#k' -> (ps, speed). '+cN' holds sound c for N frames (hold_of); '#k' only changes the
    random seed (the seed hashes the whole string). Cut options (src_options) are not part of the sound."""
    base = src_core(src).split('#')[0]
    ps, speed = (base.split('@')[0], float(base.split('@')[1])) if '@' in base else (base, 1.0)
    return ps.split('+')[0], speed


def hold_of(src):
    """{index in ps: frames} for a source with '+cN' ('vˈæn+v10': Kokoro holds the v for 10 frames, 250 ms), else None."""
    base = src_core(src).split('#')[0].split('@')[0]
    if '+' not in base:
        return None
    ps, h = base.split('+')
    return {ps.index(h[0]): int(h[1:])}


def take_tag(src):
    return re.sub(r'[^a-z0-9_]', '', ''.join(TAG.get(ch, ch) for ch in src))


def take_file(tdir, group, name, kind):
    """Where a run keeps one take: letter sounds cut from a word are named by their source, the rest by kind."""
    cut = group == 'sounds' and name not in P.WHOLE_VOWELS
    return os.path.join(tdir, group, '%s__%s.wav' % (name, take_tag(kind) if cut else kind))


def alt_spellings(group, name):
    """Other ways to write a clip for Kokoro: phonemes.WHOLE_MORE for whole vowels, WORD_MORE for words."""
    return P.WHOLE_MORE.get(name, []) if group == 'sounds' else P.WORD_MORE.get(name, [])


def alt_label(alt):
    """The start of a take's kind when it was written another way: 'kʰˈeɪk' -> 'kʰeɪk_'."""
    return alt.replace('ˈ', '').replace('ː', ':') + '_'


def picked_spelling(name):
    """The other spelling the owner picked for a word (used in its sentence too), or None."""
    kind = P.PICKED.get('words/' + name, '')
    return next((alt for alt in P.WORD_MORE.get(name, []) if kind.startswith(alt_label(alt))), None)


def picked_spec(spec, src):
    """A letter-sound spec that makes only the source PICKED names, with its cut options ('dˈʌt~50': keep
    50 ms of the vowel; 'vˈæn+v10=200^6': 200 ms long with 6 dB more hiss)."""
    base = src_core(src)
    if base not in spec['sources']:
        raise ValueError('PICKED names %r for /%s/, which is not one of its sources' % (src, spec['id']))
    return dict(spec, sources=[base], trace_options=[], length_options=[], boost_options=[], option_sets=[], **src_options(src))


def picked_spelling_of(name, kind):
    return any(kind.startswith(alt_label(a)) for a in P.WORD_MORE.get(name, []))


def generation_pick(group, name, exploratory=False):
    return None if exploratory else P.PICKED.get(group + '/' + name)


def cut_variants(spec, picked=None, exploratory=False):
    """(spec, source, identity) for each distinct candidate's exact settings."""
    if picked and not exploratory:
        pinned = picked_spec(spec, picked)
        return [(pinned, pinned['sources'][0], picked)]
    variants = []
    for src in spec['sources']:
        variants.append((spec, src, src))
        for key, sign, values in (('trace_ms', '~', spec.get('trace_options', [])),
                                  ('target_ms', '=', spec.get('length_options', [])),
                                  ('boost_db', '^', spec.get('boost_options', []))):
            variants += [(dict(spec, **{key: value}), src, src + '%s%d' % (sign, value)) for value in values]
        for combo in spec.get('option_sets', []):
            label = src + ''.join('%s%d' % (sign, combo[key]) for sign, key in OPTION.items() if key in combo)
            variants.append((dict(spec, **combo), src, label))
    return variants


def comparison_fingerprint(cid, shown, live_digest):
    encoded = json.dumps({'id': cid, 'shown': shown, 'live': live_digest}, sort_keys=True).encode('utf-8')
    return hashlib.sha256(encoded).hexdigest()
