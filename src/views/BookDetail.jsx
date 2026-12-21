import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { IoArrowBack, IoCartOutline } from "react-icons/io5";
import "./BookDetail.css";
import BookGrid from "../components/BookGrid/BookGrid.jsx";
import Loader from "../components/Loader/Loader.jsx";
import QuantitySelector from "../components/QuantitySelector/QuantitySelector.jsx";
import ReviewList from "../components/ReviewList/ReviewList.jsx";
import StarRating from "../components/StarRating/StarRating.jsx";
import StockBadge from "../components/StockBadge/StockBadge.jsx";
import { useBooks } from "../hooks/useBooks.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useCart } from "../hooks/useCart.js";
import { formatLanguage, formatPrice } from "../utils/format.js";

const RELATED_COUNT = 5;

export default function BookDetail() {
  const { bookId } = useParams();
  const { books, loading, error } = useBooks();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [bookId]);

  if (loading) {
    return (
      <section className="book-detail">
        <Loader message="Cargando libro…" />
      </section>
    );
  }

  if (error) {
    return (
      <section className="book-detail">
        <p className="book-detail__error" role="alert">{error}</p>
      </section>
    );
  }

  const book = books.find((item) => item.id === bookId);

  if (!book || !book.active) {
    return (
      <section className="book-detail book-detail--unavailable">
        <h1 className="book-detail__title">Libro no disponible</h1>
        <p>El libro que buscas no existe o ya no está a la venta.</p>
        <Link to="/home" className="book-detail__button">
          Volver al catálogo
        </Link>
      </section>
    );
  }

  return <BookDetailContent key={book.id} book={book} books={books} />;
}

function BackLink() {
  const navigate = useNavigate();
  const location = useLocation();

  if (location.key === "default") {
    return (
      <Link to="/home" className="book-detail__back">
        <IoArrowBack aria-hidden="true" /> Volver al catálogo
      </Link>
    );
  }

  return (
    <button type="button" className="book-detail__back" onClick={() => navigate(-1)}>
      <IoArrowBack aria-hidden="true" /> Volver
    </button>
  );
}

function BookDetailContent({ book, books }) {
  const { lines, addToCart, stockOf } = useCart();
  // La pestaña del navegador muestra el título del libro (P1-07).
  useDocumentTitle(book.title);
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState(null);

  const {
    id, title, author, category, publisher, year, pages, language, format,
    isbn, price, stock, rating, coverUrl, synopsis, reviews,
  } = book;

  const inCart = lines.find((line) => line.bookId === id)?.quantity ?? 0;
  const available = stockOf(id);
  const selected = Math.min(quantity, Math.max(available, 1));

  const otherEditions = books.filter(
    (item) => item.active && item.id !== id && item.title === title && item.author === author
  );
  const related = books
    .filter((item) => item.active && item.category === category && item.title !== title)
    .toSorted((a, b) => b.rating - a.rating)
    .slice(0, RELATED_COUNT);

  const handleAddToCart = () => {
    const added = addToCart(book, selected);
    if (added) {
      setFeedback({
        type: "success",
        text: selected === 1 ? "Se añadió 1 unidad al carrito." : `Se añadieron ${selected} unidades al carrito.`,
      });
      setQuantity(1);
    } else {
      setFeedback({ type: "error", text: "No se pudo añadir al carrito. Comprueba la disponibilidad." });
    }
  };

  const details = [
    ["Formato", format],
    ["Editorial", publisher],
    ["Primera publicación", year],
    ["Páginas", pages],
    ["Idioma", formatLanguage(language)],
    ["ISBN", isbn],
    ["Categoría", category],
  ];

  return (
    <article className="book-detail">
      <BackLink />

      <div className="book-detail__main">
        <div className="book-detail__cover">
          <img src={coverUrl} alt={`Portada de ${title}`} width="300" height="450" />
        </div>

        <div className="book-detail__info">
          <span className="book-detail__category">{category}</span>
          <h1 className="book-detail__title">{title}</h1>
          <p className="book-detail__author">
            de <strong>{author}</strong>
          </p>
          <div className="book-detail__rating">
            <StarRating rating={rating} />
            <span>
              ({reviews.length} {reviews.length === 1 ? "reseña" : "reseñas"})
            </span>
          </div>

          <div className="book-detail__purchase">
            <div className="book-detail__price-row">
              <span className="book-detail__price">{formatPrice(price)}</span>
              <StockBadge stock={available} />
            </div>
            <p className="book-detail__format">
              {format} · {pages} páginas
            </p>

            {available > 0 ? (
              <div className="book-detail__actions">
                <QuantitySelector value={selected} onChange={setQuantity} max={available} />
                <button type="button" className="book-detail__button" onClick={handleAddToCart}>
                  <IoCartOutline aria-hidden="true" /> Añadir al carrito
                </button>
              </div>
            ) : (
              <button type="button" className="book-detail__button" disabled>
                {stock > 0 ? "Ya tienes todas las unidades en el carrito" : "Agotado"}
              </button>
            )}

            {inCart > 0 && (
              <p className="book-detail__in-cart">
                Tienes {inCart} {inCart === 1 ? "unidad" : "unidades"} en el carrito.
              </p>
            )}
            <p className={`book-detail__feedback book-detail__feedback--${feedback?.type ?? "none"}`} aria-live="polite">
              {feedback?.text}
            </p>
          </div>

          {otherEditions.length > 0 && (
            <div className="book-detail__editions">
              <h2 className="book-detail__subtitle">Otras ediciones</h2>
              <ul className="book-detail__edition-list">
                {otherEditions.map((edition) => (
                  <li key={edition.id}>
                    <Link to={`/books/${edition.id}`} className="book-detail__edition">
                      <span>{edition.format}</span>
                      <strong>{formatPrice(edition.price)}</strong>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <section className="book-detail__section">
            <h2 className="book-detail__subtitle">Sinopsis</h2>
            <p className="book-detail__synopsis">{synopsis}</p>
          </section>

          <section className="book-detail__section">
            <h2 className="book-detail__subtitle">Detalles del producto</h2>
            <dl className="book-detail__specs">
              {details.map(([label, value]) => (
                <div key={label} className="book-detail__spec">
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>

      <section className="book-detail__section">
        <h2 className="book-detail__subtitle">Reseñas ({reviews.length})</h2>
        <ReviewList reviews={reviews} />
      </section>

      {related.length > 0 && (
        <section className="book-detail__section">
          <h2 className="book-detail__subtitle">Más de {category}</h2>
          <BookGrid books={related} />
        </section>
      )}
    </article>
  );
}
