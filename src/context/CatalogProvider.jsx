import { useCallback, useEffect, useState } from "react";
import { CatalogContext } from "./CatalogContext.js";
import { useAuth } from "../hooks/useAuth.js";
import { api } from "../api/client.js";

// El catálogo ya no vive en el navegador: se lee de la base de datos única
// (data/db.json) a través del servidor. Así, lo que el personal cambia en el
// panel de administración (precios, stock, portadas, reseñas aprobadas...)
// aparece en la tienda, y lo que se vende en la tienda descuenta el stock que
// ve el panel.

const NUMERIC_FIELDS = ["price", "stock", "year", "pages", "rating"];

function normalize(data) {
  const result = { ...data };
  NUMERIC_FIELDS.forEach((field) => {
    if (field in result) result[field] = Number(result[field]);
  });
  return result;
}

export default function CatalogProvider({ children }) {
  const { isAdmin } = useAuth();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [auditLog, setAuditLog] = useState([]);

  const reload = useCallback(async () => {
    try {
      setBooks(await api("/tienda/libros"));
      setError("");
    } catch (err) {
      setError(err.message || "No se pudo cargar el catálogo.");
    } finally {
      setLoading(false);
    }
  }, []);

  const reloadAudit = useCallback(async () => {
    try {
      setAuditLog(await api("/tienda/auditoria"));
    } catch {
      setAuditLog([]);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    if (isAdmin) reloadAudit();
  }, [isAdmin, reloadAudit]);

  const getBook = (id) => books.find((book) => book.id === id);

  const replaceBook = (saved) =>
    setBooks((previous) => previous.map((book) => (book.id === saved.id ? saved : book)));

  const addBook = async (data) => {
    const book = await api("/tienda/libros", { method: "POST", body: normalize(data) });
    setBooks((previous) => [...previous, book]);
    reloadAudit();
    return book;
  };

  const updateBook = async (id, changes) => {
    if (!getBook(id)) return false;
    replaceBook(await api(`/tienda/libros/${id}`, { method: "PUT", body: normalize(changes) }));
    reloadAudit();
    return true;
  };

  const setActive = (id, active) => updateBook(id, { active });

  const checkStock = (lines) =>
    lines
      .map((line) => {
        const book = getBook(line.bookId);
        const available = book?.active ? book.stock : 0;
        return { ...line, available };
      })
      .filter((line) => line.quantity > line.available);

  // El servidor ya descontó el stock al guardar el pedido; aquí solo se
  // refleja al instante y luego se relee el catálogo para quedar al día.
  const discountStock = (lines) => {
    const sold = new Map();
    lines.forEach((line) => {
      sold.set(line.bookId, (sold.get(line.bookId) ?? 0) + line.quantity);
    });
    setBooks((previous) =>
      previous.map((book) =>
        sold.has(book.id) ? { ...book, stock: Math.max(0, book.stock - sold.get(book.id)) } : book
      )
    );
    reload();
  };

  const value = {
    books,
    loading,
    error,
    auditLog: isAdmin ? auditLog : [],
    getBook,
    addBook,
    updateBook,
    setActive,
    checkStock,
    discountStock,
    reload,
  };

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}
