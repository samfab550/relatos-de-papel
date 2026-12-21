import { IoChevronBack, IoChevronForward } from "react-icons/io5";
import "./Pagination.css";

export default function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  return (
    <nav className="pagination" aria-label="Paginación del catálogo">
      <button
        type="button"
        className="pagination__button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
      >
        <IoChevronBack aria-hidden="true" />
        Anterior
      </button>
      <span className="pagination__status" aria-live="polite">
        Página {page} de {totalPages}
      </span>
      <button
        type="button"
        className="pagination__button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
      >
        Siguiente
        <IoChevronForward aria-hidden="true" />
      </button>
    </nav>
  );
}
