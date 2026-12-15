"""Approximate phone comparison and availability of vowel measurements."""
import unicodedata

import numpy as np

KOKORO_TO_IPA = {'A': 'eɪ', 'I': 'aɪ', 'O': 'oʊ', 'W': 'aʊ', 'Y': 'ɔɪ', 'ʧ': 'tʃ', 'ʤ': 'dʒ', 'ᵊ': 'ə', 'ɐ': 'ə'}
IPA_VOWELS = set('aeiouæɑɒɔəɛɪʊʌɜɐᵻ') | {'eɪ', 'aɪ', 'oʊ', 'aʊ', 'ɔɪ'}
HEARD_SPLIT = {'ɚ': ['ə', 'ɹ'], 'ɝ': ['ə', 'ɹ'], 'n̩': ['ə', 'n'], 'l̩': ['ə', 'l'], 'əl': ['ə', 'l'],
               'aɪə': ['aɪ', 'ə'], 'aɪɚ': ['aɪ', 'ə', 'ɹ'], 'eə': ['ɛ', 'ə'], 'ɫ': ['l'], 'ɾ': ['t'],
               'ᵻ': ['ɪ'], 'ɐ': ['ə'], 'ɜ': ['ə']}
# Sounds the recognizer, or ordinary American speech, uses for one another.
SAME = [{'ɑ', 'ɒ', 'ɔ'}, {'ɔ', 'o', 'oʊ'}, {'ə', 'ʌ'}, {'t', 'ʔ', 'd'}, {'i', 'ɪ'}]
REDUCED = {'ə', 'ɪ', 'ʌ', 'i', 'ɛ', 'ʊ'}   # what an unstressed vowel may come out as
NUMBER_WORDS = {'zɪɹoʊ': 'zero', 'wʌn': 'one', 'tu': 'two', 'θɹi': 'three', 'fɔɹ': 'four', 'faɪv': 'five',
                'sɪks': 'six', 'sɛvən': 'seven', 'eɪt': 'eight', 'naɪn': 'nine', 'tɛn': 'ten'}
MAX_MISMATCH = 0.35   # share of a line's sounds that may differ before the line is flagged


def expected_phones(ps):
    """Kokoro phonemes -> [(IPA phone, stressed vowel?, word index)]."""
    out = []
    for w, word in enumerate(ps.split()):
        stress = False
        for c in word:
            if c in 'ˈˌ':
                stress = True
                continue
            if unicodedata.category(c).startswith('P'):
                continue
            p = KOKORO_TO_IPA.get(c, c)
            vowel = p in IPA_VOWELS
            out.append((p, vowel and stress, w))
            if vowel:
                stress = False
    return out


def split_heard(s):
    """The recognizer's output -> simple phones (no length marks, r-coloured vowels split)."""
    out = []
    for tok in s.split():
        if tok in HEARD_SPLIT:
            out += HEARD_SPLIT[tok]
            continue
        t = tok.replace('ː', '')
        if t in HEARD_SPLIT:
            out += HEARD_SPLIT[t]
        elif len(t) > 1 and t.endswith('ɹ') and t[:-1] in IPA_VOWELS | {'o'}:
            out += [t[:-1], 'ɹ']
        else:
            out.append(t)
    return [p for i, p in enumerate(out) if i == 0 or p != out[i - 1]]  # "ɹ ɹ", "i i": one sound


def _sub_cost(e, h):
    p, stressed, _ = e
    if p == h or any(p in s and h in s for s in SAME):
        return 0
    if p in IPA_VOWELS and not stressed and h in REDUCED:
        return 0
    return 1


def _del_costs(expected):
    """An unstressed vowel may be swallowed, an r after a vowel may be weak, and a sound shared by
    two neighbouring words ("three equals", "plus six") is said once."""
    out = []
    for i, (p, stressed, _) in enumerate(expected):
        weak_r = p == 'ɹ' and i and expected[i - 1][0] in IPA_VOWELS
        shared = i and expected[i - 1][0] == p and expected[i - 1][2] != expected[i][2]
        out.append(0 if (p in IPA_VOWELS and not stressed) or weak_r or shared else 1)
    return out


def _ins_cost(h):
    return 0 if h == 'ʔ' else 1  # a glottal catch before a vowel is ordinary speech


def phone_diffs(expected, heard):
    """Aligns the two and returns the differences that matter:
    [{'kind': 'sub'|'del'|'ins', 'expected', 'heard', 'word', 'where': 'start'|'end'|'mid'}]."""
    n, m = len(expected), len(heard)
    dc = _del_costs(expected)
    D = np.zeros((n + 1, m + 1))
    D[1:, 0] = np.cumsum(dc)
    D[0, 1:] = np.cumsum([_ins_cost(h) for h in heard])
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            D[i, j] = min(D[i - 1, j - 1] + _sub_cost(expected[i - 1], heard[j - 1]),
                          D[i - 1, j] + dc[i - 1],
                          D[i, j - 1] + _ins_cost(heard[j - 1]))
    out, i, j = [], n, m
    while i or j:
        if i and j and D[i, j] == D[i - 1, j - 1] + _sub_cost(expected[i - 1], heard[j - 1]):
            if _sub_cost(expected[i - 1], heard[j - 1]):
                out.append({'kind': 'sub', 'expected': expected[i - 1][0], 'heard': heard[j - 1],
                            'word': expected[i - 1][2], 'where': 'mid'})
            i, j = i - 1, j - 1
        elif i and D[i, j] == D[i - 1, j] + dc[i - 1]:
            if dc[i - 1]:
                out.append({'kind': 'del', 'expected': expected[i - 1][0], 'heard': None,
                            'word': expected[i - 1][2], 'where': 'mid'})
            i -= 1
        else:
            if _ins_cost(heard[j - 1]):
                where = 'start' if i == 0 else 'end' if i == n else 'mid'
                word = expected[min(i, n - 1)][2] if n else 0
                out.append({'kind': 'ins', 'expected': None, 'heard': heard[j - 1], 'word': word, 'where': where})
            j -= 1
    return out[::-1]


def _plain(word):
    return ''.join(p for p, _, _ in expected_phones(word))


# ---------------------------------------------------------------- vowels
# The recognizer can't be trusted to tell short i, e and a apart on this voice: it heard a real "tin"
# as "ten" and a good "six" as "sex". So those vowels in number words are measured instead (F1/F2),
# with the recognizer only finding where the vowel is:
#   - a count said on its own is compared with the voice's own careful hid, head and had, made the
#     same way (vowel_problems);
#   - inside a sentence vowels drift toward the middle, so a careful reference would call a fluent
#     "seven" a "sivven". Each number word is compared with the same word in the other lines instead
#     (vowel_outliers). Deliberately wrong vowels ("sex", "tin", "sivven") sat 4.0 to 9.7 spreads
#     away; good lines stayed within 3.6. The subtlest, "sivven", is close to the line.

UNSURE = {'ɪ', 'ɛ', 'æ'}
REF_WORDS = {'ɪ': ('hˈɪd.', 'bˈɪd.'), 'ɛ': ('hˈɛd.', 'bˈɛd.'), 'æ': ('hˈæd.', 'bˈæd.')}
REF_NAMES = {'ɪ': 'the "i" of hid', 'ɛ': 'the "e" of head', 'æ': 'the "a" of had'}
W2V2_FRAME_S = 0.02
W2V2_PAD_S = 0.5     # qa.pad adds this much silence before the clip


def ctc_align(lp, ids, blank=0):
    """Most likely CTC path for the token ids through log-probabilities lp (frames x vocab).
    Returns (first frame, last frame + 1) for each token, or None if the clip is too short."""
    T = lp.shape[0]
    ext = [blank]
    for i in ids:
        ext += [i, blank]
    S = len(ext)
    dp = np.full((T, S), -np.inf)
    back = np.zeros((T, S), dtype=int)
    dp[0, 0] = lp[0, ext[0]]
    if S > 1:
        dp[0, 1] = lp[0, ext[1]]
    for t in range(1, T):
        for s in range(S):
            cands = [(dp[t - 1, s], s)]
            if s >= 1:
                cands.append((dp[t - 1, s - 1], s - 1))
            if s >= 2 and ext[s] != blank and ext[s] != ext[s - 2]:
                cands.append((dp[t - 1, s - 2], s - 2))
            v, k = max(cands)
            dp[t, s] = v + lp[t, ext[s]]
            back[t, s] = k
    s = S - 1 if S == 1 or dp[T - 1, S - 1] >= dp[T - 1, S - 2] else S - 2
    if not np.isfinite(dp[T - 1, s]):
        return None
    path = [s]
    for t in range(T - 1, 0, -1):
        s = back[t, s]
        path.append(s)
    path = path[::-1]
    spans = [None] * len(ids)
    for t, s in enumerate(path):
        if s % 2:
            k = (s - 1) // 2
            spans[k] = (spans[k][0], t + 1) if spans[k] else (t, t + 1)
    return spans if all(spans) else None


def nearest_vowel(f, refs):
    return min(refs, key=lambda v: np.hypot(*np.log(np.array(f, float) / np.array(refs[v], float))))


def gender_of(voice):
    """'f' or 'm' from a Kokoro voice name (af_heart, am_michael), for the formant tracker."""
    return 'm' if voice[1:2] == 'm' else 'f'


def vowel_formants(x, sr, t0, t1, gender='f'):
    import qa
    mid, half = (t0 + t1) / 2, max(0.02, (t1 - t0) / 4)
    f = qa.formants(x, sr, max(0, mid - half), min(len(x) / sr, mid + half), gender)
    return (f['F1'], f['F2']) if f and f.get('F1') and f.get('F2') else None




def align_phones(ps, lp, rec):
    """Where each expected sound is: (expected phones the recognizer knows, [(first, last+1) frame])."""
    exp = [e for e in expected_phones(ps) if rec.has(e[0]) or any(rec.has(o) for o in rec.equiv.get(e[0], []))]
    if not exp:
        return [], None
    _, variant = rec.best_variant(lp, [p for p, _, _ in exp])
    return exp, ctc_align(lp.numpy() if hasattr(lp, 'numpy') else lp, [rec.tokens(p)[0] for p in variant], rec.blank)


def _secs(frame):
    return frame * W2V2_FRAME_S - W2V2_PAD_S


def word_spans(ps, exp, spans):
    """[(start s, end s, punctuation after?)] for each word of the line, or None. exp and spans come
    from align_phones."""
    if not spans:
        return None
    out = []
    for w, word in enumerate(ps.split()):
        mine = [spans[k] for k, e in enumerate(exp) if e[2] == w]
        if mine:
            out.append((_secs(min(a for a, _ in mine)), _secs(max(b for _, b in mine)),
                        unicodedata.category(word[-1]).startswith('P')))
    return out


def measure_number_vowels(x, sr, ps, exp, spans, gender='f'):
    """[{'word', 'vowel', 'F1', 'F2'}] for the stressed short i, e and a in each number word. exp and
    spans come from align_phones."""
    ps_words = ps.split()
    out = []
    for p, stressed, w in expected_phones(ps):
        name = NUMBER_WORDS.get(_plain(ps_words[w]))
        if not (name and stressed and p in UNSURE):
            continue
        entry = {'word': name, 'vowel': p}
        k = next((k for k, e in enumerate(exp) if e == (p, stressed, w)), None)
        if not spans or k is None:
            entry['unavailable'] = 'no vowel alignment'
        else:
            f = vowel_formants(x, sr, _secs(spans[k][0]), _secs(spans[k][1]), gender)
            if f:
                entry.update(F1=round(f[0]), F2=round(f[1]))
            else:
                entry['unavailable'] = 'formants could not be measured'
        out.append(entry)
    return out


def vowel_problems(found, refs):
    """For a count said on its own: is each vowel nearest the voice's own careful hid / head / had?
    (Inside a sentence vowels drift toward the middle, so those are compared with each other instead:
    see vowel_outliers.)"""
    out = []
    for v in found:
        if v.get('unavailable'):
            out.append('Listen to %s: %s.' % (v['word'], v['unavailable']))
        elif not UNSURE.issubset(refs):
            out.append('Listen to %s: vowel references are incomplete.' % v['word'])
        else:
            got = nearest_vowel((v['F1'], v['F2']), refs)
            if got != v['vowel']:
                out.append('"%s": its vowel is closer to %s than to %s (F1 %d, F2 %d)' % (
                    v['word'], REF_NAMES[got], REF_NAMES[v['vowel']], v['F1'], v['F2']))
    return out


VOWEL_Z = 3.9        # how far (in spreads) a vowel may sit from the same word in the other lines:
                     # good lines stay within 3.6; deliberately wrong vowels sat 4.0 ("sivven") to 9.7
VOWEL_F1_Z = 2.5     # ...and its height (F1) must be off by this much: i, e and a differ mostly in
                     # height, and an odd F2 with a normal F1 (under 1 spread) is the tracker slipping
VOWEL_MIN_LINES = 8  # a word needs this many lines to be compared
VOWEL_MAD_FLOOR = 0.03


def vowel_outliers(found):
    """found: [{'clip', 'word', 'F1', 'F2'}] from the sentence lines. Each number word's vowel is
    compared with the same word in the other lines (median and spread of log F1 and F2); one that sits
    far off sounds different (a "sivven" among "sevens"). Returns {clip: [reasons]}."""
    out = {}
    by_word = {}
    for v in found:
        if not v.get('unavailable'):
            by_word.setdefault(v['word'], []).append(v)
    for word, vs in by_word.items():
        if len(vs) < VOWEL_MIN_LINES:
            continue
        logs = np.log(np.array([[v['F1'], v['F2']] for v in vs], float))
        med = np.median(logs, axis=0)
        mad = np.maximum(np.median(np.abs(logs - med), axis=0) * 1.4826, VOWEL_MAD_FLOOR)
        for v, lg in zip(vs, logs):
            z = (lg - med) / mad
            if np.hypot(*z) > VOWEL_Z and abs(z[0]) > VOWEL_F1_Z:
                out.setdefault(v['clip'], []).append(
                    '"%s" sounds unlike the same word in the other lines (vowel F1 %d, F2 %d; usually %d, %d)' % (
                        word, v['F1'], v['F2'], np.exp(med[0]), np.exp(med[1])))
    return out


def sound_diffs(ps, heard):
    """Where the recognizer's sounds differ from the line's, leaving out short i, e and a heard as one
    another (it can't tell them apart on this voice)."""
    return [d for d in phone_diffs(expected_phones(ps), split_heard(heard))
            if not (d['kind'] == 'sub' and d['expected'] in UNSURE and d['heard'] in UNSURE)]


def phone_problems(ps, heard):
    """Reasons a line's sounds don't match, from the recognizer's output (a space-separated string)."""
    exp = expected_phones(ps)
    if not exp:
        return []
    diffs = sound_diffs(ps, heard)
    out = []
    for d in diffs:
        if d['kind'] == 'ins' and d['where'] in ('start', 'end'):
            out.append('an extra sound %s the line (heard /%s/)' % ('before' if d['where'] == 'start' else 'after',
                                                                  d['heard']))
    for w, word in enumerate(ps.split()):
        name = NUMBER_WORDS.get(_plain(word))
        mine = [d for d in diffs if d['word'] == w and d['where'] == 'mid']
        if name and mine:
            said = ', '.join('/%s/ for /%s/' % (d['heard'] or '-', d['expected'] or '-') for d in mine)
            out.append('"%s" sounds off (heard %s)' % (name, said))
    if len(diffs) / len(exp) > MAX_MISMATCH:
        out.append('%d of %d sounds differ (heard /%s/)' % (len(diffs), len(exp), heard))
    return out



def vocabulary_reviews(ps):
    """Number-word references do not establish ordinary short-vowel pronunciation."""
    out = []
    for w, word in enumerate(ps.split()):
        if _plain(word) in NUMBER_WORDS:
            continue
        if any(stressed and p in UNSURE for p, stressed, index in expected_phones(ps) if index == w):
            out.append('Listen to word %d: short i, e and a are uncertain in the sound recognizer.' % (w + 1))
    return out


def sentence_vowel_reviews(found, others):
    out = []
    for v in found:
        if v.get('unavailable'):
            out.append('Listen to %s: %s.' % (v['word'], v['unavailable']))
        elif sum(1 for other in others if other['word'] == v['word'] and not other.get('unavailable')) < VOWEL_MIN_LINES - 1:
            out.append('Listen to %s: too few measured references in other lines.' % v['word'])
    return out
