// Traducción entre el esquema único de la base de datos (campos en español, el que usa
// el panel de administración) y la forma que esperan los componentes de la tienda.

const cover = id => `https://picsum.photos/seed/${id}/300/450`;

/** Reseñas aprobadas de un libro, con la forma que pinta <ReviewList>. */
export const resenasDe = (resenas, libroId) =>
  resenas
    .filter(r => r.libroId === libroId && r.estado === 'aprobada')
    .map(r => ({ id: r.id, user: r.cliente, rating: Number(r.valoracion) || 0, comment: r.texto, date: r.fecha || '' }));

/** Libro de la base de datos → libro de la tienda. */
export const libroToBook = (l, reviews = []) => ({
  id: l.id,
  code: l.codigo,
  isbn: l.isbn || '',
  title: l.titulo,
  author: l.autor,
  category: l.categoria || 'General',
  publisher: l.editorial || '',
  year: Number(l.anio) || (l.fechaEdicion ? Number(String(l.fechaEdicion).slice(0, 4)) : null),
  pages: Number(l.paginas) || null,
  language: l.idioma || 'es',
  format: l.formato || 'Tapa blanda',
  active: l.activo !== false,
  price: Number(l.precio) || 0,
  stock: Number(l.stock) || 0,
  rating: Number(l.valoracion) || 0,
  coverUrl: l.portada || cover(l.id),
  synopsis: l.resumen || '',
  reviews,
});

const MAPA = {
  title: 'titulo', author: 'autor', category: 'categoria', publisher: 'editorial', year: 'anio', pages: 'paginas',
  language: 'idioma', format: 'formato', active: 'activo', price: 'precio', stock: 'stock', rating: 'valoracion',
  coverUrl: 'portada', synopsis: 'resumen', isbn: 'isbn', code: 'codigo',
};
const NUM = ['anio', 'paginas', 'precio', 'stock', 'valoracion'];

/** Cambios enviados por la tienda (campos en inglés) → campos de la base de datos. */
export function bookToLibro(b = {}) {
  const out = {};
  Object.entries(MAPA).forEach(([en, es]) => {
    if (b[en] === undefined) return;
    out[es] = NUM.includes(es) ? Number(b[en]) : es === 'activo' ? Boolean(b[en]) : b[en];
  });
  return out;
}
