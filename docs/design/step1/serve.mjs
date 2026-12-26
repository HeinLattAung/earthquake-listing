// Shows the chosen design at http://localhost:5201. Run: node serve.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const root = import.meta.dirname, types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2' };
createServer(async (req, res) => {
  const asked = new URL(req.url, 'http://x').pathname, path = normalize(decodeURIComponent(asked === '/' ? '/main.html' : asked)), type = types[extname(path)];
  try { if (!type) throw 0; const body = await readFile(join(root, path)); res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }).end(body); }
  catch { res.writeHead(404).end('Not found. Try /main.html, /a.html, /b.html or /c.html'); }
}).listen(5201, '127.0.0.1');
