import "./Home.css";
import BookGrid from "../components/BookGrid/BookGrid.jsx";
import Loader from "../components/Loader/Loader.jsx";
import Pagination from "../components/Pagination/Pagination.jsx";
import SearchBar from "../components/SearchBar/SearchBar.jsx";
import { useBooks } from "../hooks/useBooks.js";
import { useBookSearch } from "../hooks/useBookSearch.js";
import { usePagination } from "../hooks/usePagination.js";

const PAGE_SIZE = 20;

export default function Home() {
  const { books, loading, error } = useBooks();

  const activeBooks = books.filter((book) => book.active);
  const { query, setQuery, term, results, clearSearch } = useBookSearch(activeBooks);
  const { pageItems, page, totalPages, totalItems, goToPage } = usePagination(results, PAGE_SIZE);

  return (
    <section className="home">
      <SearchBar value={query} onChange={setQuery} onClear={clearSearch} />

      {loading && <Loader message="Cargando catálogo…" />}

      {!loading && error && (
        <p className="home__error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <header className="home__header">
            <h1 className="home__title">{term ? "Resultados" : "Catálogo"}</h1>
            <p className="home__count" aria-live="polite">
              {totalItems} {totalItems === 1 ? "libro encontrado" : "libros encontrados"}
              {term && ` para «${term}»`}
            </p>
          </header>

          {totalItems === 0 ? (
            <div className="home__empty">
              <p>
                {term
                  ? `No hay libros cuyo título contenga «${term}».`
                  : "No hay libros disponibles en este momento."}
              </p>
              {term && (
                <button type="button" className="home__clear" onClick={clearSearch}>
                  Limpiar búsqueda
                </button>
              )}
            </div>
          ) : (
            <>
              <BookGrid books={pageItems} />
              <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />
            </>
          )}
        </>
      )}
    </section>
  );
}
