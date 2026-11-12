"""Identify the audio a phrase review checks and its relation to the shipped clip."""
import os

from engine import sha


def review_source(vdir, lab, entry, live=False):
    cid = entry['id']
    shipped = os.path.join(lab, 'assets', 'audio', 'phrases', cid + '.mp3')
    wav = os.path.join(vdir, 'wav', cid + '.wav')
    mp3 = os.path.join(vdir, 'phrases', cid + '.mp3')
    if live:
        if not os.path.exists(shipped):
            raise FileNotFoundError('The lab does not ship %s' % shipped)
        return {'path': shipped, 'playback': os.path.relpath(shipped, vdir), 'source': 'shipped MP3',
                'sha256': sha(shipped), 'shipped_equivalent': True}
    linked = (os.path.exists(mp3) and os.path.exists(shipped) and sha(mp3) == sha(shipped)
              and entry.get('sha256_wav') == sha(wav) and entry.get('sha256_mp3') == sha(mp3))
    return {'path': wav, 'playback': os.path.relpath(wav, vdir), 'source': 'run WAV',
            'sha256': sha(wav), 'shipped_equivalent': linked}


def source_label(source):
    if source['source'] == 'shipped MP3':
        return 'Review source: shipped MP3.'
    if source['shipped_equivalent']:
        return 'Review source: run WAV; manifest hashes link it to the shipped MP3.'
    return 'Review source: run WAV. This review does not establish what the shipped MP3 says; use --review --live.'


def review_target(entry, current, eng, spoken, live=False):
    """Keep synthesis text and hashes intact when reviewing a different shipped source."""
    if live:
        return {'text': current['text'], 'kokoro': eng.g2p(spoken(current['text']))}
    return {'text': entry['text'], 'kokoro': entry['kokoro']}


def checked_phonemes(entry):
    return entry.get('review_target', {}).get('kokoro', entry['kokoro'])
