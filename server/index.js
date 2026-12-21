// Relatos de Papel · servidor local (tu PC, un VPS...): API + archivos subidos + la SPA
// compilada (dist/). En Vercel no se usa: allí la API es la función api/servidor.js y
// Vercel sirve dist/ directamente.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle, MIME } from './app.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 3000;

function enviar(res, f, cache) {
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': cache });
  fs.createReadStream(f).pipe(res);
}

// Archivos de dist/ y, para las rutas de React Router (BrowserRouter), index.html.
function estatico(req, res) {
  const p = new URL(req.url, 'http://x').pathname;
  let f;
  try { f = path.normalize(path.join(DIST, decodeURIComponent(p))); } catch { res.writeHead(400); return res.end('Ruta no válida'); }
  if (f.startsWith(DIST + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) return enviar(res, f, p.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
  if (path.extname(p)) { res.writeHead(404); return res.end('No encontrado'); }
  const index = path.join(DIST, 'index.html');
  if (fs.existsSync(index)) return enviar(res, index, 'no-cache');
  res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Falta compilar el front: ejecuta "npm run build" (o usa "npm run dev" en desarrollo).');
}

http.createServer(async (req, res) => {
  if (!(await handle(req, res))) estatico(req, res);
}).listen(PORT, () => console.log(`Relatos de Papel (tienda + administración) → http://localhost:${PORT}`));
