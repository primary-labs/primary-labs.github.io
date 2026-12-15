#!/usr/bin/env node
/* Primary Labs · a preview server that tells the browser never to cache, so a plain reload always
   shows the files on disk (Firefox kept mixing old and new files from python3 -m http.server).

     node tools/serve.js [port]      from anywhere; port 8000 by default

   Like python3 -m http.server it answers on every network interface, so a tablet on the same
   network can open the labs. Hidden files and folders (.git, .claude) are not served. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.txt': 'text/plain; charset=utf-8'
};

/* The file a URL path names, or null for one outside the site or hidden. */
function resolve(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split(/[?#]/)[0]); } catch (e) { return null; }
  const file = path.join(ROOT, p);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return null;
  if (path.relative(ROOT, file).split(path.sep).some((part) => part.startsWith('.'))) return null;
  return file;
}

function handle(req, res) {
  const send = (status, headers, body) => {
    res.writeHead(status, Object.assign({ 'Cache-Control': 'no-store' }, headers));
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, { Allow: 'GET, HEAD' }, '');
  let file = resolve(req.url);
  if (!file) return send(404, {}, 'Not found');
  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory()) {
      if (!req.url.split(/[?#]/)[0].endsWith('/')) return send(301, { Location: req.url.replace(/^[^?#]*/, '$&/') }, '');
      file = path.join(file, 'index.html');
    }
    fs.readFile(file, (readErr, body) => {
      if (readErr) return send(404, {}, 'Not found');
      send(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' }, body);
    });
  });
}

/* Starts the server; host is left out to answer on every interface. Resolves with the server. */
function start(port, host) {
  const server = http.createServer(handle);
  return new Promise((done, fail) => {
    server.once('error', fail);
    server.listen(port, host, () => done(server));
  });
}

module.exports = { start, resolve };

if (require.main === module) {
  const port = Number(process.argv[2] || 8000);
  start(port).then(() => {
    console.log('Serving Primary Labs at http://localhost:' + port + '/ with caching off. Ctrl+C stops it.');
  }, (err) => {
    console.error(err.code === 'EADDRINUSE' ? 'Port ' + port + ' is in use. Try: node tools/serve.js ' + (port + 1) : err.message);
    process.exit(1);
  });
}
