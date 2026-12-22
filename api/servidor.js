// Función de Vercel: toda la API (/api/...) y los archivos subidos (/uploads/...).
// vercel.json reenvía aquí esas rutas con la ruta original en el parámetro "__p".
// La base de datos única vive en un almacén privado de Vercel Blob (server/storage.js).
import { handle } from '../server/app.js';

export default async function servidor(req, res) {
  const url = new URL(req.url, 'http://x');
  const ruta = url.searchParams.get('__p') || '';
  url.searchParams.delete('__p');
  req.url = '/' + ruta.replace(/^\/+/, '') + url.search;
  if (!(await handle(req, res))) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Recurso no encontrado' }));
  }
}
