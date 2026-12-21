import { useCatalog } from "./useCatalog.js";

// Libros del catálogo tal como llegan del servidor (base de datos única).
// Mientras carga devuelve una lista vacía para que las vistas muestren el <Loader>.
export function useBooks() {
  const { books, loading, error } = useCatalog();
  return { books: loading ? [] : books, loading, error };
}
