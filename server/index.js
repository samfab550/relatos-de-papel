// Relatos de Papel · servidor único (tienda + administración) — Node >= 20, sin dependencias.
//
//   /api/login, /api/me, /api/logout, /api/clave  → sesión compartida (clientes y personal)
//   /api/tienda/...                               → catálogo, pedidos y auditoría de la tienda
//   /api/<colección>                              → CRUD del área administrativa (solo personal)
//   /uploads/...                                  → archivos subidos (data/uploads)
//   resto                                         → la SPA compilada (dist/), con vuelta a index.html
//
// Toda la información vive en UN solo directorio: data/ (db.json + uploads/).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { libroToBook, bookToLibro, resenasDe } from './mappers.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 3000;
const DATA = path.join(ROOT, 'data');
const DBF = path.join(DATA, 'db.json'), SEED = path.join(DATA, 'seed.json'), UP = path.join(DATA, 'uploads');
const DIST = path.join(ROOT, 'dist');

const COLS = ['libros', 'usuarios', 'contactos', 'roles', 'reclamos', 'resenas', 'cupones', 'pedidos'];
const UNICO = { libros: 'codigo', usuarios: 'codigo', contactos: 'codigo', roles: 'codigo', cupones: 'codigo' };
const SOLO_EDITAR = ['pedidos']; // se crean desde la tienda, el panel solo cambia su estado
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.pdf': 'application/pdf', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const TIPOS = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf' };
const IVA = 0.15;

const uid = () => crypto.randomBytes(6).toString('hex');
const hash = (p, s = crypto.randomBytes(16).toString('hex')) => s + ':' + crypto.scryptSync(p, s, 32).toString('hex');
const okPass = (p, h) => { const [s, x] = (h || ':').split(':'); if (!s || !x) return false; const y = hash(p, s).split(':')[1]; return x.length === y.length && crypto.timingSafeEqual(Buffer.from(x, 'hex'), Buffer.from(y, 'hex')); };
const fail = (s, m) => Object.assign(new Error(m), { status: s });
const r2 = n => Math.round(n * 100) / 100;
const low = s => String(s || '').trim().toLowerCase();

// ---------- Base de datos (archivo JSON único) ----------
fs.mkdirSync(UP, { recursive: true });
if (!fs.existsSync(DBF)) fs.copyFileSync(SEED, DBF);
const db = JSON.parse(fs.readFileSync(DBF, 'utf8'));
[...COLS, 'ventas', 'auditoria'].forEach(k => { db[k] ||= []; });
const guardar = () => { const t = DBF + '.tmp'; fs.writeFileSync(t, JSON.stringify(db, null, 2)); fs.renameSync(t, DBF); };

const auditar = (me, action, libro, fields = []) => {
  db.auditoria.unshift({ id: 'AU-' + Date.now() + '-' + uid().slice(0, 5), date: new Date().toISOString(), action, bookId: libro.id, bookTitle: libro.titulo, fields, user: me.correo });
  db.auditoria.length = Math.min(db.auditoria.length, 1000);
};
const nextBookId = () => 'BK-' + String(db.libros.reduce((m, l) => Math.max(m, Number(String(l.id).slice(3)) || 0), 0) + 1).padStart(4, '0');

// ---------- Utilidades HTTP ----------
const json = (res, s, o) => { res.writeHead(s, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
const leer = req => new Promise((ok, ko) => { let n = 0; const b = []; req.on('data', c => { n += c.length; if (n > 8e6) { ko(fail(413, 'Archivo demasiado grande (máx. 5 MB)')); req.destroy(); } else b.push(c); }); req.on('end', () => { try { ok(b.length ? JSON.parse(Buffer.concat(b)) : {}); } catch { ko(fail(400, 'JSON no válido')); } }); req.on('error', ko); });

// ---------- Sesiones compartidas: personal (usuarios) y clientes (contactos) ----------
const sesiones = new Map(); // token -> { tipo, id }
const intentos = new Map();
const rolDe = u => db.roles.find(r => r.id === u.rolId) || { nombre: '', modulos: [] };
const sinHash = ({ hash: _hash, ...r }) => r;
const conCuenta = c => ({ ...sinHash(c), cuentaWeb: !!c.hash }); // clientes: ¿pueden entrar a la tienda?
const publico = (a, r) => (a === 'contactos' ? conCuenta(r) : a === 'usuarios' ? sinHash(r) : r);
function pub(tipo, r) {
  if (tipo === 'personal') {
    const rol = rolDe(r);
    return { id: r.id, tipo, name: r.nombre, email: r.correo, role: 'admin', rol: rol.nombre, modulos: rol.modulos, debeCambiar: !!r.debeCambiar, foto: r.foto || '', phone: r.telefono || '', address: r.direccion || '', memberSince: r.desde || '' };
  }
  return { id: r.id, tipo, name: r.nombre, email: r.correo, role: 'customer', rol: 'Lector', modulos: [], debeCambiar: false, foto: '', phone: r.telefono || '', address: r.direccion || '', memberSince: r.desde || '' };
}
function sesion(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, ''), s = sesiones.get(token);
  if (!s) return null;
  const rec = (s.tipo === 'personal' ? db.usuarios : db.contactos).find(x => x.id === s.id);
  if (!rec || rec.habilitado === false) { sesiones.delete(token); return null; }
  return { token, tipo: s.tipo, me: rec };
}

async function login(req, res) {
  const { correo = '', clave = '' } = await leer(req), mail = low(correo), k = req.socket.remoteAddress + mail, t = intentos.get(k) || { n: 0, hasta: 0 };
  if (t.hasta > Date.now()) throw fail(429, 'Demasiados intentos. Espera un minuto.');
  // El personal tiene prioridad: si el correo es del panel, la sesión es de administración.
  let tipo = 'personal', u = db.usuarios.find(x => low(x.correo) === mail);
  if (!u) { tipo = 'cliente'; u = db.contactos.find(x => x.hash && low(x.correo) === mail); }
  if (!u || !okPass(clave, u.hash)) { t.n++; if (t.n >= 5) { t.hasta = Date.now() + 6e4; t.n = 0; } intentos.set(k, t); throw fail(401, 'Correo o contraseña incorrectos.'); }
  if (u.habilitado === false) throw fail(403, 'Tu cuenta está deshabilitada.');
  intentos.delete(k);
  const token = crypto.randomBytes(24).toString('hex'); sesiones.set(token, { tipo, id: u.id });
  return json(res, 200, { token, user: pub(tipo, u) });
}

// ---------- Tienda en línea ----------
async function tienda(req, res, [recurso, id], s) {
  const m = req.method;
  if (recurso === 'libros') {
    if (m === 'GET') return json(res, 200, db.libros.map(l => libroToBook(l, resenasDe(db.resenas, l.id))));
    if (!s || s.tipo !== 'personal') throw fail(401, 'Sesión no válida');
    const mods = rolDe(s.me).modulos; if (!mods.includes('*') && !mods.includes('libros')) throw fail(403, 'No tienes permiso para el catálogo');
    const b = await leer(req), datos = bookToLibro(b);
    if (m === 'POST') {
      const nuevo = { activo: true, valoracion: 0, popularidad: 0, posicion: db.libros.length + 1, ...datos, id: nextBookId() };
      nuevo.codigo ||= nuevo.id; nuevo.portada ||= `https://picsum.photos/seed/${nuevo.id}/300/450`;
      db.libros.push(nuevo); auditar(s.me, 'alta', nuevo); guardar();
      return json(res, 201, libroToBook(nuevo, []));
    }
    if (m === 'PUT') {
      const l = db.libros.find(x => x.id === id); if (!l) throw fail(404, 'No existe el libro');
      const campos = Object.keys(datos).filter(k => k !== 'id' && datos[k] !== l[k]);
      campos.forEach(k => { l[k] = datos[k]; });
      if (campos.length) { auditar(s.me, campos.length === 1 && campos[0] === 'activo' ? (l.activo ? 'reactivación' : 'retirada') : 'edición', l, campos); guardar(); }
      return json(res, 200, libroToBook(l, resenasDe(db.resenas, l.id)));
    }
    throw fail(405, 'Método no permitido');
  }
  if (!s) throw fail(401, 'Sesión no válida');
  if (recurso === 'auditoria') { if (s.tipo !== 'personal') throw fail(403, 'Solo personal'); return json(res, 200, db.auditoria); }
  if (recurso === 'pedidos') {
    const mail = low(s.me.correo);
    if (m === 'GET') return json(res, 200, db.pedidos.filter(p => low(p.userEmail) === mail).sort((a, b) => new Date(b.date) - new Date(a.date)));
    if (m !== 'POST') throw fail(405, 'Método no permitido');
    const { lines = [] } = await leer(req);
    if (!Array.isArray(lines) || !lines.length) throw fail(400, 'El pedido no tiene libros');
    const items = lines.map(x => {
      const l = db.libros.find(b => b.id === x.bookId), q = Math.floor(Number(x.quantity));
      if (!l || l.activo === false) throw fail(409, 'Un libro del carrito ya no está disponible');
      if (!(q > 0)) throw fail(400, 'Cantidad no válida');
      if (l.stock < q) throw fail(409, `Stock insuficiente de «${l.titulo}» (quedan ${l.stock})`);
      return { l, q };
    });
    items.forEach(({ l, q }) => { l.stock -= q; });
    const subtotal = r2(items.reduce((a, { l, q }) => a + l.precio * q, 0)), taxes = r2(subtotal * IVA);
    const pedido = {
      id: 'PED-' + Date.now().toString(36).toUpperCase(), userEmail: s.me.correo, cliente: s.me.nombre, date: new Date().toISOString(), status: 'Pagado', canal: 'web',
      lines: items.map(({ l, q }) => ({ bookId: l.id, title: l.titulo, author: l.autor, unitPrice: l.precio, quantity: q })), subtotal, taxes, total: r2(subtotal + taxes)
    };
    db.pedidos.push(pedido); guardar();
    return json(res, 201, pedido);
  }
  throw fail(404, 'Recurso no encontrado');
}

// ---------- API ----------
async function api(req, res, partes) {
  const [a, id] = partes, m = req.method;
  if (a === 'login' && m === 'POST') return login(req, res);
  if (a === 'recuperar' && m === 'POST') { await leer(req); return json(res, 200, { ok: true }); }
  const s = sesion(req);
  if (a === 'tienda') return tienda(req, res, partes.slice(1), s);
  if (!s) throw fail(401, 'Sesión no válida');
  if (a === 'logout') { sesiones.delete(s.token); return json(res, 200, { ok: true }); }
  if (a === 'me') return json(res, 200, pub(s.tipo, s.me));
  if (a === 'clave' && m === 'POST') {
    const { nueva = '' } = await leer(req);
    if (nueva.length < 8) throw fail(400, 'La clave debe tener al menos 8 caracteres');
    s.me.hash = hash(nueva); s.me.debeCambiar = false; guardar(); return json(res, 200, pub(s.tipo, s.me));
  }

  // Desde aquí: área administrativa, solo para el personal.
  if (s.tipo !== 'personal') throw fail(403, 'Esta sección es solo para el personal');
  const me = s.me, mods = rolDe(me).modulos, can = k => mods.includes('*') || mods.includes(k);
  if (a === 'upload' && m === 'POST') {
    const { data = '' } = await leer(req), mt = /^data:([\w/+.-]+);base64,(.+)$/s.exec(data);
    if (!mt || !TIPOS[mt[1]]) throw fail(400, 'Formato no permitido (PNG, JPG, WEBP, GIF o PDF)');
    const buf = Buffer.from(mt[2], 'base64'); if (buf.length > 5 * 1024 * 1024) throw fail(413, 'Archivo demasiado grande (máx. 5 MB)');
    const nombre = uid() + '.' + TIPOS[mt[1]]; fs.writeFileSync(path.join(UP, nombre), buf);
    return json(res, 201, { url: '/uploads/' + nombre, size: buf.length });
  }
  if (a === 'ventas') {
    if (m === 'GET') return json(res, 200, db.ventas);
    if (m !== 'POST') throw fail(405, 'Método no permitido');
    if (!can('ventas')) throw fail(403, 'No tienes permiso para este módulo');
    const b = await leer(req), cli = db.contactos.find(x => x.id === b.clienteId);
    if (!cli) throw fail(400, 'Selecciona un cliente');
    if (!/^\d{10,13}$/.test(b.ci || '')) throw fail(400, 'CI no válida (10 a 13 dígitos)');
    if (!Array.isArray(b.items) || !b.items.length) throw fail(400, 'Añade al menos un libro');
    const items = b.items.map(i => { const l = db.libros.find(x => x.id === i.id), c = Math.floor(+i.cant); if (!l || !(c > 0)) throw fail(400, 'Línea de venta no válida'); if (l.stock < c) throw fail(409, `Stock insuficiente de «${l.titulo}» (quedan ${l.stock})`); return { l, c }; });
    items.forEach(({ l, c }) => { l.stock -= c; });
    const subtotal = r2(items.reduce((x, { l, c }) => x + l.precio * c, 0)), iva = r2(subtotal * IVA);
    const v = { id: uid(), numero: String(db.ventas.length + 1).padStart(6, '0'), fecha: new Date().toISOString(), clienteId: cli.id, cliente: cli.nombre, ci: b.ci, vendedor: me.nombre, items: items.map(({ l, c }) => ({ id: l.id, codigo: l.codigo, titulo: l.titulo, pvp: l.precio, cant: c })), subtotal, iva, total: r2(subtotal + iva) };
    db.ventas.push(v); guardar(); return json(res, 201, v);
  }
  if (!COLS.includes(a)) throw fail(404, 'Recurso no encontrado');
  if (m === 'GET') return json(res, 200, db[a].map(r => publico(a, r)));
  if (!can(a)) throw fail(403, 'No tienes permiso para este módulo');
  const lista = db[a];
  if (m === 'DELETE') {
    if (SOLO_EDITAR.includes(a)) throw fail(405, 'Los pedidos no se eliminan');
    const i = lista.findIndex(x => x.id === id); if (i < 0) throw fail(404, 'No existe el registro');
    if (a === 'usuarios' && id === me.id) throw fail(409, 'No puedes eliminar tu propia cuenta');
    if (a === 'libros') auditar(me, 'baja', lista[i]);
    lista.splice(i, 1); guardar(); return json(res, 200, { ok: true });
  }
  if (m !== 'POST' && m !== 'PUT') throw fail(405, 'Método no permitido');
  if (m === 'POST' && SOLO_EDITAR.includes(a)) throw fail(405, 'Los pedidos se crean desde la tienda');
  let b = await leer(req); delete b.hash; delete b.debeCambiar; delete b.cuentaWeb;
  if (a === 'pedidos') b = { status: b.status, nota: b.nota || '' }; // del pedido solo se gestiona el estado
  const prev = m === 'PUT' ? lista.find(x => x.id === id) : null;
  if (m === 'PUT' && !prev) throw fail(404, 'No existe el registro');
  const k = UNICO[a];
  if (k && !String(b[k] || '').trim()) throw fail(400, 'El código es obligatorio');
  if (k && lista.some(x => x[k] === b[k] && x.id !== id)) throw fail(409, `Ya existe un registro con el código ${b[k]}`);
  if (a === 'cupones') b.codigo = String(b.codigo).trim().toUpperCase();
  if (a === 'usuarios' || a === 'contactos') {
    if (!/^\S+@\S+\.\S+$/.test(b.correo || '')) throw fail(400, 'Correo no válido');
    if (lista.some(x => low(x.correo) === low(b.correo) && x.id !== id)) throw fail(409, 'Ese correo ya está registrado');
    if (a === 'usuarios' && !prev && !b.clave) throw fail(400, 'La clave temporal es obligatoria');
    if (b.clave) { if (b.clave.length < 8) throw fail(400, 'La clave debe tener al menos 8 caracteres'); b.hash = hash(b.clave); if (a === 'usuarios') b.debeCambiar = true; }
    delete b.clave;
    if (a === 'usuarios' && prev && prev.id === me.id && b.habilitado === false) throw fail(409, 'No puedes deshabilitar tu propia cuenta');
    if (!prev && !b.desde) b.desde = new Date().toISOString().slice(0, 10);
  }
  let campos = [];
  if (a === 'libros') {
    ['precio', 'stock'].forEach(f => { if (!(+b[f] >= 0)) throw fail(400, `${f} no válido`); b[f] = +b[f]; });
    ['anio', 'paginas', 'valoracion', 'popularidad', 'posicion'].forEach(f => { if (b[f] !== undefined && b[f] !== '') b[f] = +b[f] || 0; });
    if (prev) campos = Object.keys(b).filter(f => f !== 'id' && JSON.stringify(b[f]) !== JSON.stringify(prev[f]));
  }
  const rec = prev ? Object.assign(prev, b, { id }) : { ...(a === 'libros' && { activo: true, valoracion: 0 }), ...b, id: a === 'libros' ? nextBookId() : uid() };
  if (a === 'libros' && !rec.portada) rec.portada = `https://picsum.photos/seed/${rec.id}/300/450`;
  if (!prev) lista.push(rec);
  if (a === 'libros' && (!prev || campos.length)) auditar(me, prev ? 'edición' : 'alta', rec, campos);
  guardar(); return json(res, prev ? 200 : 201, publico(a, rec));
}

// ---------- Archivos estáticos: uploads y SPA compilada ----------
function enviar(res, f, cache) {
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': cache });
  fs.createReadStream(f).pipe(res);
}
function estatico(req, res, p) {
  const esUp = p.startsWith('/uploads/'), base = esUp ? UP : DIST, rel = esUp ? p.slice(9) : p.slice(1);
  let f;
  try { f = path.normalize(path.join(base, decodeURIComponent(rel))); } catch { res.writeHead(400); return res.end('Ruta no válida'); }
  const dentro = f.startsWith(base + path.sep);
  if (dentro && fs.existsSync(f) && fs.statSync(f).isFile()) return enviar(res, f, p.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
  if (esUp || path.extname(p)) { res.writeHead(404); return res.end('No encontrado'); }
  const index = path.join(DIST, 'index.html'); // rutas de React Router (BrowserRouter)
  if (fs.existsSync(index)) return enviar(res, index, 'no-cache');
  res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Falta compilar el front: ejecuta "npm run build" (o usa "npm run dev" en desarrollo).');
}

http.createServer(async (req, res) => {
  try {
    const p = new URL(req.url, 'http://x').pathname;
    if (p.startsWith('/api/')) await api(req, res, p.slice(5).split('/').filter(Boolean)); else estatico(req, res, p);
  } catch (e) { if (!e.status) console.error(e); if (!res.headersSent) json(res, e.status || 500, { error: e.status ? e.message : 'Error interno del servidor' }); }
}).listen(PORT, () => console.log(`Relatos de Papel (tienda + administración) → http://localhost:${PORT}`));
