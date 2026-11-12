"""Failure, resumption and selection checks without model synthesis."""
import contextlib
import io
import json
import os
from pathlib import Path
import tempfile
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np
import soundfile as sf

import engine as E
import letter_chains as LC
import letter_review as review
import letter_takes as takes
import phonemes as P
import monster_math as MM
import phrase_phones as phones
import phrase_sources as sources
import review_files
import save_masters
from engine import SR, sha


class Exploration(unittest.TestCase):
    def test_picks_pin_rebuilds_and_allow_word_and_whole_vowel_exploration(self):
        for group, name in [('words', 'cake'), ('sounds', 'oi')]:
            self.assertEqual(takes.generation_pick(group, name), P.PICKED[group + '/' + name])
            self.assertIsNone(takes.generation_pick(group, name, exploratory=True))
            self.assertTrue(takes.alt_spellings(group, name))

    def test_picked_ng_has_one_faithful_take_and_distinct_exploratory_files(self):
        ng = next(s for s in P.SOUNDS if s['id'] == 'ng')
        picked = P.PICKED['sounds/ng']
        faithful = takes.cut_variants(ng, picked)
        self.assertEqual(len(faithful), 1)
        spec, src, label = faithful[0]
        self.assertEqual((spec['trace_ms'], spec['target_ms'], label), (100, 200, picked))
        self.assertEqual(spec['option_sets'], [])
        made = takes.cut_variants(ng, picked, exploratory=True)
        labels = [label for _, _, label in made]
        self.assertGreater(len(labels), 1)
        self.assertEqual(len(set(labels)), len(labels))
        paths = [takes.take_file('/takes', 'sounds', 'ng', label) for label in labels]
        self.assertEqual(len(set(paths)), len(paths))
        self.assertIn(picked, labels)
        for candidate, src, label in made:
            for key, value in takes.src_options(label).items():
                self.assertEqual(candidate[key], value)


class CommandRouting(unittest.TestCase):
    def run_clip(self, group, name, explore, previous=False):
        out = tempfile.TemporaryDirectory()
        self.addCleanup(out.cleanup)
        self.last_out = out.name
        if previous:
            vdir = Path(out.name, 'af_heart'); (vdir / group).mkdir(parents=True)
            wav = vdir / group / (name + '.wav')
            sf.write(wav, np.ones(2400, 'float32') * 0.1, SR)
            mp3 = wav.with_suffix('.mp3'); mp3.write_bytes(b'previous unshipped MP3')
            self.previous_bytes = wav.read_bytes()
            review_files.atomic_json(str(vdir / 'manifest.json'), {'to_hear': [], 'clips': [
                {'id': group + '/' + name, 'group': group, 'name': name, 'take': 'previous-picked',
                 'status': 'picked', 'sha256': sha(wav), 'mp3_sha256': sha(mp3), 'reasons': [], 'takes': []}]})
        argv = ['letter_chains.py', '--out', out.name, '--only', group, '--names', name,
                '--zipa', '/fake', '--w2v2', '/fake'] + (['--all-takes'] if explore else [])
        content = {'words': [{'word': 'cake', 'target': ['k', 'eɪ', 'k'], 'kokoro': 'kˈAk', 'check_vowel': None}],
                   'tiles': [], 'sentences': []}
        def words(eng, voice, ps, kinds):
            return [{'kind': kind, 'audio': np.zeros(2400, 'float32'), 'cut': None, 'ps': ps} for kind in kinds]
        def cut(eng, voice, spec, src, *args):
            return {'audio': np.zeros(2400, 'float32'), 'src': src}
        def checked(*args):
            for key, value in takes.src_options(args[0].get('src', '')).items():
                self.assertEqual(args[0][key], value)
            return {'reasons': [], 'hard': [], 'notes': [], 'score': 1}
        def encode(wav, mp3, kbps):
            Path(mp3).write_bytes(b'fake encoded bytes')
            return sha(mp3)
        rec = SimpleNamespace(name='fake', model_dir='/fake')
        with contextlib.ExitStack() as stack, contextlib.redirect_stdout(io.StringIO()):
            for target, value in [('load_content', content), ('Kokoro', object()),
                                  ('build_refs', ({}, {}, [], 200)), ('version', 'fake'),
                                  ('shipped_vowel_level', -20)]:
                stack.enter_context(patch.object(LC, target, return_value=value))
            stack.enter_context(patch.object(LC.sys, 'argv', argv))
            stack.enter_context(patch.object(LC.qa, 'Zipa', return_value=rec))
            stack.enter_context(patch.object(LC.qa, 'W2V2', return_value=rec))
            stack.enter_context(patch.object(LC, 'word_takes', side_effect=words))
            stack.enter_context(patch.object(LC, 'continuous_take', side_effect=cut))
            stack.enter_context(patch.object(LC, 'check_word', side_effect=checked))
            stack.enter_context(patch.object(LC, 'check_sound', side_effect=checked))
            stack.enter_context(patch.object(LC, 'add_happiness', side_effect=lambda c, *args: c))
            stack.enter_context(patch.object(LC.qa, 'voiced_ms', return_value=80))
            stack.enter_context(patch.object(LC, 'to_mp3', side_effect=encode))
            LC.main()
        manifest = json.loads(Path(out.name, 'af_heart/manifest.json').read_text())
        return next(c for c in manifest['clips'] if c['id'] == group + '/' + name)

    def test_commands_explore_and_rebuild_picked_words_whole_vowels_and_cut_sounds(self):
        for group, name in [('words', 'cake'), ('sounds', 'oi'), ('sounds', 'ng')]:
            with self.subTest(group=group, name=name):
                faithful = self.run_clip(group, name, False)
                exploratory = self.run_clip(group, name, True)
                self.assertEqual(faithful['take'], P.PICKED[group + '/' + name])
                self.assertEqual(len(faithful['takes']), 1)
                self.assertGreater(len(exploratory['takes']), 1)
                self.assertEqual(len(exploratory['takes']), len({t['kind'] for t in exploratory['takes']}))

    def test_exploration_keeps_unshipped_prior_choice_bytes_and_comparison(self):
        entry = self.run_clip('words', 'cake', True, previous=True)
        vdir = Path(self.last_out, 'af_heart')
        snapshot = entry['previous_choice']
        self.assertEqual(snapshot['source'], 'previous run choice')
        self.assertEqual(snapshot['take'], 'previous-picked')
        self.assertEqual((vdir / snapshot['path']).read_bytes(), self.previous_bytes)
        self.assertEqual(sha(vdir / snapshot['path']), snapshot['sha256'])
        saved = json.loads((vdir / Path(snapshot['path']).with_suffix('.json')).read_text())
        self.assertEqual(saved['entry']['take'], 'previous-picked')
        self.assertEqual((vdir / Path(snapshot['path']).with_suffix('.mp3')).read_bytes(), b'previous unshipped MP3')
        page = (vdir / 'listen.html').read_text()
        self.assertIn('Previous run choice (previous-picked)', page)
        self.assertIn(snapshot['path'], page)
        manifest = json.loads((vdir / 'manifest.json').read_text())
        self.assertLessEqual(len(manifest['on_page']['words/cake']), LC.LISTEN_TAKES)


class Checkpoints(unittest.TestCase):
    def test_partial_checkpoint_preserves_answers_pending_rejections_and_shown_takes(self):
        with tempfile.TemporaryDirectory() as out:
            vdir = os.path.join(out, 'af_heart')
            files = review_files.RunFiles(vdir)
            earlier = {'words/cat': {'id': 'words/cat', 'group': 'words', 'name': 'cat', 'status': 'picked'},
                       'sounds/ng': {'id': 'sounds/ng', 'group': 'sounds', 'name': 'ng', 'status': 'check'}}
            manifest = {'clips': [{'id': 'words/dog', 'group': 'words', 'name': 'dog', 'status': 'check'}],
                        'rejected': {'sounds/ng': ['old']}, 'on_page': {'sounds/ng': ['shown']}}
            Path(files.path('words')).mkdir()
            Path(files.path('words/dog.wav')).write_bytes(b'new choice')
            Path(files.path('takes/words')).mkdir(parents=True)
            Path(files.path('takes/words/dog__iso.wav')).write_bytes(b'new take')
            review.checkpoint(files, manifest, earlier, ['sounds/ng'])
            saved, pending, rejected = review.earlier_run(os.path.join(vdir, 'manifest.json'))
            self.assertEqual(pending, ['sounds/ng', 'words/dog'])
            self.assertEqual(saved['words/cat']['status'], 'picked')
            self.assertEqual(rejected, {'sounds/ng': ['old']})
            self.assertEqual(review.load_manifest(vdir)[1]['on_page'], {'sounds/ng': ['shown']})
            self.assertEqual(Path(out, 'takes/af_heart/words/dog__iso.wav').read_bytes(), b'new take')
            files.folder.cleanup()

    def test_failed_commit_restores_audio_and_manifest(self):
        with tempfile.TemporaryDirectory() as vdir:
            dst = Path(vdir, 'word.wav'); dst.write_bytes(b'old audio')
            manifest = Path(vdir, 'manifest.json'); manifest.write_text('{"clips": []}')
            src = Path(vdir, 'new.wav'); src.write_bytes(b'new audio')
            replace = os.replace
            def fail_manifest(source, target):
                if target == str(manifest):
                    raise OSError('disk failure after replacing audio')
                return replace(source, target)
            with patch.object(review_files.os, 'replace', side_effect=fail_manifest), self.assertRaises(OSError):
                review_files.commit_files(vdir, [(str(src), str(dst))], {'clips': ['new']})
            self.assertEqual(dst.read_bytes(), b'old audio')
            self.assertEqual(json.loads(manifest.read_text()), {'clips': []})
            self.assertFalse(Path(vdir, '.review-transaction.json').exists())

    def test_opening_an_interrupted_run_rolls_back_unrecorded_files(self):
        with tempfile.TemporaryDirectory() as vdir:
            dst = Path(vdir, 'word.wav'); dst.write_bytes(b'partial replacement')
            backup = Path(vdir, '.previous'); backup.mkdir()
            Path(backup, '0').write_bytes(b'old audio')
            manifest = Path(vdir, 'manifest.json'); manifest.write_text('{"clips": [], "to_hear": []}')
            review_files.atomic_json(os.path.join(vdir, '.review-transaction.json'), {
                'previous': [[str(dst), str(backup / '0')]], 'backup_dir': str(backup)})
            self.assertEqual(review.earlier_run(str(manifest)), ({}, [], {}))
            self.assertEqual(dst.read_bytes(), b'old audio')


class BatchPicks(unittest.TestCase):
    def setup_run(self, out):
        vdir = Path(out, 'af_heart'); vdir.mkdir()
        clips = []
        for name in ['cat', 'dog']:
            wav = vdir / 'words' / (name + '.wav'); wav.parent.mkdir(exist_ok=True)
            wav.write_bytes(b'old ' + name.encode())
            wav.with_suffix('.mp3').write_bytes(b'old MP3')
            take = Path(takes.take_file(os.path.join(out, 'takes/af_heart'), 'words', name, 'iso'))
            take.parent.mkdir(parents=True, exist_ok=True)
            sf.write(take, np.zeros(2400, dtype='float32'), SR)
            clips.append({'id': 'words/' + name, 'group': 'words', 'name': name,
                          'takes': [{'kind': 'iso', 'score': 1, 'reasons': []}], 'status': 'check'})
        review_files.atomic_json(str(vdir / 'manifest.json'), {
            'clips': clips, 'to_hear': ['words/cat', 'words/dog'],
            'on_page_sha256': {'words/' + name: {'iso': sha(takes.take_file(os.path.join(out, 'takes/af_heart'),
                                                                        'words', name, 'iso'))}
                               for name in ['cat', 'dog']}})
        return vdir

    def box(self, out, *names):
        return ', '.join('words/' + name + '=iso|' + sha(takes.take_file(os.path.join(out, 'takes/af_heart'),
                                                                      'words', name, 'iso')) for name in names)

    def assert_old(self, vdir, manifest):
        self.assertEqual((vdir / 'words/cat.wav').read_bytes(), b'old cat')
        self.assertEqual((vdir / 'words/dog.wav').read_bytes(), b'old dog')
        self.assertEqual((vdir / 'manifest.json').read_bytes(), manifest)

    def test_missing_later_pick_leaves_first_and_manifest_unchanged(self):
        with tempfile.TemporaryDirectory() as out:
            vdir = self.setup_run(out); manifest = (vdir / 'manifest.json').read_bytes()
            with self.assertRaises(SystemExit):
                review.ship_picks(out, 'af_heart', self.box(out, 'cat') + ', words/dog=missing|' + '0' * 64)
            self.assert_old(vdir, manifest)

    def test_encoding_failure_after_first_staged_pick_leaves_choices_unchanged(self):
        with tempfile.TemporaryDirectory() as out:
            vdir = self.setup_run(out); manifest = (vdir / 'manifest.json').read_bytes()
            calls = []
            def encode(wav, mp3, kbps):
                calls.append(wav)
                if len(calls) == 2:
                    raise OSError('encoder failed')
                Path(mp3).write_bytes(b'encoded')
                return sha(mp3)
            with patch.object(review, 'to_mp3', side_effect=encode), self.assertRaises(OSError):
                review.ship_picks(out, 'af_heart', self.box(out, 'cat', 'dog'))
            self.assertEqual(len(calls), 2)
            self.assert_old(vdir, manifest)

    def test_overwritten_reviewed_take_is_rejected_without_changing_choices(self):
        with tempfile.TemporaryDirectory() as out:
            vdir = self.setup_run(out); manifest = (vdir / 'manifest.json').read_bytes()
            old_selection = self.box(out, 'cat')
            src = takes.take_file(os.path.join(out, 'takes/af_heart'), 'words', 'cat', 'iso')
            sf.write(src, np.ones(2400, dtype='float32') * 0.1, SR)
            with self.assertRaises(SystemExit) as raised:
                review.ship_picks(out, 'af_heart', old_selection)
            self.assertIn('--listen', str(raised.exception))
            self.assert_old(vdir, manifest)

    def test_old_selection_stays_bound_to_old_audio_after_page_rebuild(self):
        with tempfile.TemporaryDirectory() as out:
            vdir = self.setup_run(out)
            old_selection = self.box(out, 'cat')
            src = takes.take_file(os.path.join(out, 'takes/af_heart'), 'words', 'cat', 'iso')
            sf.write(src, np.ones(2400, dtype='float32') * 0.2, SR)
            review.write_listen(str(vdir), 'af_heart', review.load_manifest(str(vdir))[1])
            current_manifest = (vdir / 'manifest.json').read_bytes()
            self.assertIn('iso|' + sha(src), (vdir / 'listen.html').read_text())
            with self.assertRaises(SystemExit) as raised:
                review.ship_picks(out, 'af_heart', old_selection)
            self.assertIn('--listen', str(raised.exception))
            self.assert_old(vdir, current_manifest)

    def test_legacy_selection_without_digest_requires_a_new_selection(self):
        with tempfile.TemporaryDirectory() as out:
            vdir = self.setup_run(out); manifest = (vdir / 'manifest.json').read_bytes()
            with self.assertRaises(SystemExit) as raised:
                review.ship_picks(out, 'af_heart', 'words/cat=iso')
            self.assertIn('no audio digest', str(raised.exception))
            self.assert_old(vdir, manifest)

    def test_stale_none_response_cannot_reject_a_rebuilt_pages_unheard_take(self):
        with tempfile.TemporaryDirectory() as out:
            vdir = self.setup_run(out)
            manifest = review.load_manifest(str(vdir))[1]
            review.write_listen(str(vdir), 'af_heart', manifest)
            manifest = review.load_manifest(str(vdir))[1]
            shown = manifest['on_page_sha256']['words/cat']
            live = LC.shipped_path('words', 'cat')
            old_answer = 'None sound right: words/cat|' + takes.comparison_fingerprint('words/cat', shown, sha(live))
            src = takes.take_file(os.path.join(out, 'takes/af_heart'), 'words', 'cat', 'iso')
            sf.write(src, np.ones(2400, dtype='float32') * 0.2, SR)
            review.write_listen(str(vdir), 'af_heart', manifest)
            current = (vdir / 'manifest.json').read_bytes()
            with self.assertRaises(SystemExit) as raised:
                review.ship_picks(out, 'af_heart', old_answer)
            self.assertIn('--listen', str(raised.exception))
            self.assert_old(vdir, current)
            self.assertEqual(review.load_manifest(str(vdir))[1].get('rejected', {}), {})

    def test_legacy_none_response_requires_a_new_comparison(self):
        with tempfile.TemporaryDirectory() as out:
            vdir = self.setup_run(out); manifest = (vdir / 'manifest.json').read_bytes()
            with self.assertRaises(SystemExit) as raised:
                review.ship_picks(out, 'af_heart', 'None sound right: words/cat')
            self.assertIn('comparison digest', str(raised.exception))
            self.assert_old(vdir, manifest)


class VowelPolicy(unittest.TestCase):
    def test_story_short_vowels_require_listening_even_if_the_recognizer_agrees(self):
        for ps, heard in [('mˈɪt.', 'm ɛ t'), ('bˈæd.', 'b ɛ d'), ('bˈɛd.', 'b ɛ d')]:
            self.assertTrue(phones.vocabulary_reviews(ps))
        self.assertEqual(phones.vocabulary_reviews('dˈɑɡ.'), [])
        self.assertEqual(phones.vocabulary_reviews('sˈɪks.'), [])

    def test_uncertain_story_vowel_is_reviewed_without_becoming_a_synthesis_failure(self):
        rec = SimpleNamespace(decode=lambda lp: 'm ɛ t')
        listener = SimpleNamespace(rec=rec, listen=lambda clip, sr: None)
        with patch.object(MM, 'breathy', return_value=(None, 20)), \
                patch.object(MM, 'edge_problems', return_value=[]), \
                patch.object(MM, 'align_phones', return_value=([], None)), \
                patch.object(MM, 'glitches', return_value=[]), \
                patch.object(MM, 'creak_share', return_value=0), \
                patch('qa.hygiene', return_value=({}, [])):
            result = MM.check(np.zeros(2400), 'mitt', 'mˈɪt.', lambda clip, sr: 'mitt', listener, {}, 200, SR)
        self.assertEqual(result['reasons'], [])
        self.assertTrue(result['review'])

    def test_number_alignment_and_formants_failures_remain_visible(self):
        ps = 'sˈɪks.'; exp = phones.expected_phones(ps)
        no_alignment = phones.measure_number_vowels([], SR, ps, exp, None)
        self.assertEqual(no_alignment, [{'word': 'six', 'vowel': 'ɪ', 'unavailable': 'no vowel alignment'}])
        with patch.object(phones, 'vowel_formants', return_value=None):
            missing = phones.measure_number_vowels([], SR, ps, exp, [(30, 40)] * len(exp))
        self.assertIn('formants', missing[0]['unavailable'])
        self.assertTrue(phones.vowel_problems(missing, {}))
        self.assertEqual(phones.measure_number_vowels([], SR, 'wˈʌn.', [], None), [])

    def test_measurement_and_reference_availability_are_distinct(self):
        ps = 'sˈɪks.'; exp = phones.expected_phones(ps)
        with patch.object(phones, 'vowel_formants', return_value=(700, 2300)):
            found = phones.measure_number_vowels([], SR, ps, exp, [(30, 40)] * len(exp))
        refs = {'ɪ': (700, 2300), 'ɛ': (800, 1900), 'æ': (1000, 1900)}
        self.assertEqual(phones.vowel_problems(found, refs), [])
        self.assertIn('incomplete', phones.vowel_problems(found, {'ɪ': refs['ɪ']})[0])
        self.assertIn('too few', phones.sentence_vowel_reviews(found, [found[0]])[0])
        self.assertEqual(phones.sentence_vowel_reviews(found, found * 7), [])

    def test_unavailable_measurements_do_not_enter_outlier_math(self):
        self.assertEqual(phones.vowel_outliers([{'word': 'six', 'vowel': 'ɪ', 'clip': 'a', 'unavailable': 'alignment'}]), {})


class ReviewSources(unittest.TestCase):
    def test_candidate_mismatch_is_visible_and_live_path_is_the_actual_mp3(self):
        with tempfile.TemporaryDirectory() as folder:
            vdir = Path(folder, 'run'); (vdir / 'wav').mkdir(parents=True); (vdir / 'phrases').mkdir()
            lab = Path(folder, 'lab'); (lab / 'assets/audio/phrases').mkdir(parents=True)
            wav = vdir / 'wav/one.wav'; wav.write_bytes(b'WAV')
            mp3 = vdir / 'phrases/one.mp3'; mp3.write_bytes(b'candidate')
            live = lab / 'assets/audio/phrases/one.mp3'; live.write_bytes(b'live')
            entry = {'id': 'one', 'sha256_wav': sha(wav), 'sha256_mp3': sha(mp3)}
            candidate = sources.review_source(str(vdir), str(lab), entry)
            self.assertFalse(candidate['shipped_equivalent'])
            self.assertEqual(candidate['playback'], 'wav/one.wav')
            self.assertIn('does not establish', sources.source_label(candidate))
            self.assertEqual(sources.review_source(str(vdir), str(lab), entry, live=True)['path'], str(live))
            live.write_bytes(mp3.read_bytes())
            self.assertTrue(sources.review_source(str(vdir), str(lab), entry)['shipped_equivalent'])
            wav.write_bytes(b'changed master')
            self.assertFalse(sources.review_source(str(vdir), str(lab), entry)['shipped_equivalent'])

    def test_live_review_keeps_run_synthesis_text_and_hashes_associated(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder); vdir = root / 'run/af_heart'
            (vdir / 'phrases').mkdir(parents=True); (vdir / 'wav').mkdir()
            lab = root / 'lab'; (lab / 'assets/audio/phrases').mkdir(parents=True)
            mp3 = vdir / 'phrases/line.mp3'; mp3.write_bytes(b'old candidate')
            wav = vdir / 'wav/line.wav'; wav.write_bytes(b'old master')
            (lab / 'assets/audio/phrases/line.mp3').write_bytes(b'current shipped')
            original = {'id': 'line', 'text': 'Old line.', 'kokoro': 'ˈOld lˈIn.', 'try': 1,
                        'sha256_mp3': sha(mp3), 'sha256_wav': sha(wav), 'cuts': [], 'reasons': [], 'status': 'pass'}
            review_files.atomic_json(str(vdir / 'manifest.json'), {'clips': [original], 'settings': {'speed': 0.9}})
            checked = []
            def check(clip, text, ps, *args, **kwargs):
                checked.append((text, ps))
                return {'heard': 'Current line.', 'sounds': 'new phones', 'vowels': [], 'hnr_db': 20,
                        'hygiene': {}, 'reasons': [], 'review': []}
            argv = ['monster_math.py', '--out', str(root / 'run'), '--only', 'line', '--review', '--live']
            with contextlib.ExitStack() as stack, contextlib.redirect_stdout(io.StringIO()):
                for target, value in [('load_phrases', [{'id': 'line', 'text': 'Current line.'}]),
                                      ('Whisper', object()), ('Phones', object()), ('build_vowel_refs', ({}, 200))]:
                    stack.enter_context(patch.object(MM, target, return_value=value))
                stack.enter_context(patch.object(MM, 'LAB', str(lab)))
                stack.enter_context(patch.object(MM.sys, 'argv', argv))
                stack.enter_context(patch.object(MM, 'check', side_effect=check))
                stack.enter_context(patch.object(E, 'Kokoro', return_value=SimpleNamespace(g2p=lambda text: 'nˈu lˈIn.')))
                stack.enter_context(patch.object(E, 'version', return_value='fake'))
                stack.enter_context(patch.object(sf, 'read', return_value=(np.zeros(2400), SR)))
                MM.main()
            result = json.loads((vdir / 'manifest.json').read_text())['clips'][0]
            for key in ['text', 'kokoro', 'sha256_mp3', 'sha256_wav']:
                self.assertEqual(result[key], original[key])
            self.assertEqual(result['review_target'], {'text': 'Current line.', 'kokoro': 'nˈu lˈIn.'})
            self.assertEqual(checked, [('Current line.', 'nˈu lˈIn.')])
            self.assertEqual(result['review_source']['source'], 'shipped MP3')
            self.assertIn('Current line.', (vdir / 'listen.html').read_text())

    def test_listen_page_plays_the_source_just_reviewed(self):
        entry = {'id': 'one', 'text': 'One.', 'status': 'pass', 'order': 0, 'heard': 'one', 'reasons': [], 'cuts': [],
                 'review_source': {'source': 'run WAV', 'playback': 'wav/one.wav', 'shipped_equivalent': False}}
        manifest = {'clips': [entry], 'voice': 'af_heart', 'settings': {'speed': 0.9}}
        page = MM.listen_page(manifest)
        self.assertIn('src="wav/one.wav"', page)
        self.assertIn('does not establish', page)
        entry['review_source'] = {'source': 'shipped MP3', 'playback': '../../lab/one.mp3', 'shipped_equivalent': True}
        self.assertIn('src="../../lab/one.mp3"', MM.listen_page(manifest))


class MasterInventory(unittest.TestCase):
    def test_complete_and_missing_wav_fixtures(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder); live = root / 'labs/story-puzzles/assets/audio/phrases'; live.mkdir(parents=True)
            vdir = root / 'run'; (vdir / 'phrases').mkdir(parents=True); (vdir / 'wav').mkdir()
            for name in ['one', 'two']:
                (live / (name + '.mp3')).write_bytes(name.encode())
                (vdir / 'phrases' / (name + '.mp3')).write_bytes(name.encode())
                (vdir / 'wav' / (name + '.wav')).write_bytes(b'WAV')
            review_files.atomic_json(str(vdir / 'manifest.json'), {
                'clips': [{'id': name, 'sha256_wav': sha(vdir / 'wav' / (name + '.wav')),
                           'sha256_mp3': sha(vdir / 'phrases' / (name + '.mp3'))} for name in ['one', 'two']]})
            with patch.object(save_masters, 'REPO', str(root)):
                self.assertEqual(len(save_masters.shipped_masters('story-puzzles', str(vdir))), 2)
                (live / 'two.mp3').write_bytes(b'replaced MP3')
                (vdir / 'phrases/two.mp3').write_bytes(b'replaced MP3')
                with self.assertRaises(save_masters.IncompleteMasters) as mismatched:
                    save_masters.shipped_masters('story-puzzles', str(vdir))
                self.assertEqual(mismatched.exception.gaps, ['phrases/two: run MP3 differs from its manifest digest'])
                (live / 'two.mp3').write_bytes(b'two')
                (vdir / 'phrases/two.mp3').write_bytes(b'two')
                (vdir / 'wav/two.wav').write_bytes(b'overwritten WAV')
                with self.assertRaises(save_masters.IncompleteMasters) as overwritten:
                    save_masters.shipped_masters('story-puzzles', str(vdir))
                self.assertEqual(overwritten.exception.gaps, ['phrases/two: WAV differs from its recorded master'])
                (vdir / 'wav/two.wav').unlink()
                with self.assertRaises(save_masters.IncompleteMasters) as raised:
                    save_masters.shipped_masters('story-puzzles', str(vdir))
                self.assertEqual(raised.exception.gaps, ['phrases/two: WAV master missing'])


if __name__ == '__main__':
    unittest.main()
