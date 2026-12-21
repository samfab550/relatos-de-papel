import { Link } from "react-router";
import { IoCartOutline, IoLibraryOutline, IoSearchOutline } from "react-icons/io5";
import "./Landing.css";
import BookGrid from "../components/BookGrid/BookGrid.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useCatalog } from "../hooks/useCatalog.js";

const FEATURED_COUNT = 5;

export default function Landing() {
  const { books } = useCatalog();
  const { user } = useAuth();

  const featured = books
    .filter((book) => book.active && book.stock > 0)
    .toSorted((a, b) => b.rating - a.rating)
    .slice(0, FEATURED_COUNT);

  return (
    <div className="landing">
      <section className="landing__hero">
        <p className="landing__eyebrow">Librería online</p>
        <h1 className="landing__title">Relatos de Papel</h1>
        <p className="landing__text">
          Clásicos, novedades y autores latinoamericanos en un solo lugar. Encuentra tu próxima
          lectura entre cientos de títulos y recíbela en casa.
        </p>
        <div className="landing__actions">
          <Link to="/home" className="landing__button landing__button--primary">
            Explorar libros
          </Link>
          <Link
            to={user ? "/profile" : "/login"}
            className="landing__button landing__button--secondary"
          >
            {user ? "Mi perfil" : "Iniciar sesión"}
          </Link>
        </div>
      </section>

      <ul className="landing__features">
        <li className="landing__feature">
          <IoLibraryOutline className="landing__feature-icon" aria-hidden="true" />
          <h2 className="landing__feature-title">Catálogo amplio</h2>
          <p>Novela, poesía, ensayo, infantil, cómic y mucho más.</p>
        </li>
        <li className="landing__feature">
          <IoSearchOutline className="landing__feature-icon" aria-hidden="true" />
          <h2 className="landing__feature-title">Búsqueda rápida</h2>
          <p>Escribe parte del título y encuentra tu libro al instante.</p>
        </li>
        <li className="landing__feature">
          <IoCartOutline className="landing__feature-icon" aria-hidden="true" />
          <h2 className="landing__feature-title">Compra sencilla</h2>
          <p>Añade al carrito desde la ficha del libro y paga en pocos pasos.</p>
        </li>
      </ul>

      {featured.length > 0 && (
        <section className="landing__featured" aria-labelledby="featured-title">
          <h2 id="featured-title" className="landing__section-title">
            Los mejor valorados
          </h2>
          <BookGrid books={featured} />
        </section>
      )}
    </div>
  );
}
