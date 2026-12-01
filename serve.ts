// serve.ts — local dev server only. Serves game/ at http://localhost:8080
// so the game can be played and screenshotted in desktop Chrome.
// Not part of the game; the game itself is static files under game/.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

const root = join(import.meta.dirname, 'game');
const types: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
};
const server = createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
  const path = join(root, url === '/' ? 'index.html' : url);
  if (!path.startsWith(root) || !existsSync(path)) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' });
  res.end(readFileSync(path));
});
server.listen(8080, () => console.log('EMBERWAKE dev server: http://localhost:8080'));
