// Almacenamiento de la base de datos única (db.json) y de los archivos subidos.
//
// Hay dos modos, con la MISMA estructura "data/db.json" + "data/uploads/<archivo>":
//
//   - "carpeta" (tu PC, un VPS...): la carpeta data/ del proyecto.
//   - "blob"    (Vercel): un almacén privado de Vercel Blob. Vercel no guarda los
//                cambios que se escriben en el disco de una función, por eso allí
//                la carpeta data/ vive en Blob. Se activa solo cuando el proyecto
//                de Vercel tiene un almacén Blob conectado (BLOB_STORE_ID o
//                BLOB_READ_WRITE_TOKEN).
//
// Si se despliega en Vercel SIN conectar un almacén Blob, se usa /tmp: la tienda
// funciona, pero los cambios se pierden cuando Vercel recicla la función.
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';

const DB_BLOB = 'data/db.json';
const UP_BLOB = 'data/uploads/';

export const modoAlmacen = () =>
  process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN ? 'blob' : process.env.VERCEL ? 'temporal' : 'carpeta';

/** Carpeta local: data/ del proyecto (o /tmp en Vercel sin Blob). */
export function almacenCarpeta(dataDir, seedFile) {
  const dbf = path.join(dataDir, 'db.json'), up = path.join(dataDir, 'uploads');
  let db = null;
  return {
    modo: 'carpeta',
    async load() {
      if (db) return db;
      fs.mkdirSync(up, { recursive: true });
      if (!fs.existsSync(dbf)) fs.copyFileSync(seedFile, dbf);
      db = JSON.parse(fs.readFileSync(dbf, 'utf8'));
      return db;
    },
    async save(data) {
      db = data;
      const tmp = dbf + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
      fs.renameSync(tmp, dbf);
    },
    async putFile(nombre, buf) {
      fs.mkdirSync(up, { recursive: true });
      fs.writeFileSync(path.join(up, nombre), buf);
    },
    async getFile(nombre) {
      const f = path.join(up, nombre);
      if (!f.startsWith(up + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return null;
      return { stream: fs.createReadStream(f), contentType: null };
    },
  };
}

/**
 * Vercel Blob privado. Cada petición comprueba con la ETag si otra instancia de
 * la función cambió db.json (respuesta 304 = sin cambios, casi sin coste) y lee
 * siempre la última versión (useCache: false).
 * @param blob módulo @vercel/blob (o un sustituto con get/put para pruebas)
 */
export function almacenBlob(blob, seedFile) {
  let db = null, etag = null;
  const acceso = { access: 'private' };
  const aTexto = async stream => Buffer.from(await new Response(stream).arrayBuffer()).toString('utf8');
  return {
    modo: 'blob',
    async load() {
      const r = await blob.get(DB_BLOB, { ...acceso, useCache: false, ...(db && etag && { ifNoneMatch: etag }) });
      if (r && r.statusCode === 304 && db) return db;
      if (r && r.statusCode === 200) {
        db = JSON.parse(await aTexto(r.stream));
        etag = r.blob.etag;
        return db;
      }
      // Primer arranque: se copia la semilla al almacén.
      db = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
      await this.save(db);
      return db;
    },
    async save(data) {
      db = data;
      const r = await blob.put(DB_BLOB, JSON.stringify(data), {
        ...acceso, allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60,
      });
      etag = r.etag || null;
    },
    async putFile(nombre, buf, contentType) {
      await blob.put(UP_BLOB + nombre, buf, { ...acceso, allowOverwrite: false, addRandomSuffix: false, contentType });
    },
    async getFile(nombre) {
      const r = await blob.get(UP_BLOB + nombre, acceso);
      if (!r || r.statusCode !== 200) return null;
      return { stream: Readable.fromWeb(r.stream), contentType: r.blob.contentType };
    },
  };
}

/** Elige el almacén según dónde se ejecuta el servidor. */
export async function crearAlmacen(dataDir, seedFile) {
  const modo = modoAlmacen();
  if (modo === 'blob') return almacenBlob(await import('@vercel/blob'), seedFile);
  if (modo === 'temporal') {
    console.warn('[relatos] Vercel sin almacén Blob: los datos se guardan en /tmp y se perderán. Conecta un Blob store privado.');
    return { ...almacenCarpeta('/tmp/relatos-data', seedFile), modo: 'temporal' };
  }
  return almacenCarpeta(dataDir, seedFile);
}
