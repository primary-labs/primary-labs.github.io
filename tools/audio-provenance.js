'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const digest = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

// Validate the whole batch before builders write wrappers or metadata.
function provenance(audioDir, clips, texts, manifest) {
  const file = path.join(audioDir, 'made-from.json');
  const retained = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const supplied = new Map();
  if (manifest) {
    for (const clip of JSON.parse(fs.readFileSync(manifest, 'utf8')).clips) {
      if (supplied.has(clip.id)) throw new Error('Duplicate manifest id: ' + clip.id);
      supplied.set(clip.id, clip);
    }
  }
  const out = {};
  for (const [id, name] of Object.entries(clips)) {
    const sha256 = digest(path.join(audioDir, 'phrases', name));
    const clip = supplied.get(id);
    if (clip) {
      const expected = clip[path.extname(name).toLowerCase() === '.mp3' ? 'sha256_mp3' : 'sha256_wav'];
      if (!expected || expected !== sha256) throw new Error(id + ': manifest audio digest is missing or does not match');
      if (clip.text !== texts.get(id)) throw new Error(id + ': manifest text does not match the current phrase');
      out[id] = { text: clip.text, sha256, source: 'manifest' };
    } else if (retained[id] !== undefined) {
      const entry = retained[id];
      if (!entry || typeof entry !== 'object' || entry.sha256 !== sha256 || entry.text !== texts.get(id) ||
          !['manifest', 'legacy-text'].includes(entry.source)) {
        throw new Error(id + ': retained provenance is unresolved; supply a matching voice manifest');
      }
      out[id] = entry;
    } else if (manifest) {
      throw new Error(id + ': no matching manifest entry');
    }
  }
  return out;
}

module.exports = { provenance, digest };
