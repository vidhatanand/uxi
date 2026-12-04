#!/usr/bin/env node
// Serve ONE folder (the prototype) so reviewers can reach the prototype and nothing else.
// Usage: node serve.mjs <dir> [port=4321]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, resolve, extname, sep } from 'node:path';

const root = resolve(process.argv[2] || '.');
const port = Number(process.argv[3] || 4321);
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4',
  '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8',
};

const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = resolve(join(root, pathname));
    if (file !== root && !file.startsWith(root + sep)) return res.writeHead(403).end('Forbidden');
    // Notes stay unreachable: markdown, source maps, and a canvas's index (its notes and arrows).
    if (/\.(md|map)$/i.test(file) || /(^|[\\/])canvas\.json$/i.test(file)) return res.writeHead(404).end('Not found');
    let info = await stat(file).catch(() => null);
    if (info?.isDirectory()) { file = join(file, 'index.html'); info = await stat(file).catch(() => null); }
    if (!info) return res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
    res.writeHead(200, { 'content-type': types[extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(500).end('Error');
  }
});

server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `serve: port ${port} is busy; pass another port.` : `serve: ${e.message}`);
  process.exit(1);
});
server.listen(port, '127.0.0.1', () => console.log(`serving ${root} at http://localhost:${port}/`));
