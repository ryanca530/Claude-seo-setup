// A tiny static server with no dependencies: node server.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url)), port = Number(process.argv[2] || process.env.PORT || 8080);
const type = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
createServer(async (q, r) => {
  try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)), f = join(root, p.endsWith(sep) || p.endsWith('/') ? p + 'index.html' : p); if (!f.startsWith(root) || p.includes(sep + '.')) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': (type[extname(f)] || 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-cache' }); r.end(b); } catch { r.writeHead(404, { 'content-type': 'text/plain' }); r.end('Not found'); }
}).listen(port, () => console.log(`The Island is at http://localhost:${port}`));
