import { Link } from "react-router";
import "./BookCard.css";
import StarRating from "../StarRating/StarRating.jsx";
import StockBadge from "../StockBadge/StockBadge.jsx";
import { formatPrice } from "../../utils/format.js";

export default function BookCard({ book }) {
  const { id, title, author, coverUrl, price, stock, rating } = book;

  return (
    <article className="book-card">
      <div className="book-card__cover">
        <img src={coverUrl} alt={`Portada de ${title}`} loading="lazy" width="300" height="450" />
        <span className="book-card__badge">
          <StockBadge stock={stock} />
        </span>
      </div>
      <div className="book-card__body">
        <h3 className="book-card__title">
          <Link to={`/books/${id}`} className="book-card__link">
            {title}
          </Link>
        </h3>
        <p className="book-card__author">{author}</p>
        <div className="book-card__footer">
          <span className="book-card__price">{formatPrice(price)}</span>
          <StarRating rating={rating} variant="compact" />
        </div>
      </div>
    </article>
  );
}
