import { Link } from "react-router";
import { IoTrashOutline } from "react-icons/io5";
import "./CartItem.css";
import QuantitySelector from "../QuantitySelector/QuantitySelector.jsx";
import { coverAt } from "../../utils/cover.js";
import { formatPrice } from "../../utils/format.js";

const COVER_SIZES = {
  compact: { width: 40, height: 60 },
  detailed: { width: 64, height: 96 },
};

export default function CartItem({ item, onRemove, onQuantityChange, variant = "compact" }) {
  const { bookId, quantity, book } = item;
  const detailed = variant === "detailed";
  const { width, height } = COVER_SIZES[variant];

  return (
    <li className={`cart-item cart-item--${variant}`}>
      <img
        className="cart-item__cover"
        src={coverAt(book.coverUrl, width * 2, height * 2)}
        alt=""
        width={width}
        height={height}
        loading="lazy"
      />

      <div className="cart-item__info">
        <Link to={`/books/${bookId}`} className="cart-item__title">
          {book.title}
        </Link>
        {detailed ? (
          <>
            <span className="cart-item__meta">{book.author}</span>
            <span className="cart-item__meta">{formatPrice(book.price)} / ud.</span>
          </>
        ) : (
          <span className="cart-item__meta">
            {quantity} × {formatPrice(book.price)}
          </span>
        )}
      </div>

      <div className="cart-item__side">
        {onQuantityChange && (
          <QuantitySelector
            value={quantity}
            max={book.stock}
            onChange={(next) => onQuantityChange(bookId, next)}
            label={`Cantidad de ${book.title}`}
          />
        )}
        <span className="cart-item__total">{formatPrice(book.price * quantity)}</span>
        {onRemove && (
          <button
            type="button"
            className="cart-item__remove"
            onClick={() => onRemove(bookId)}
            aria-label={`Eliminar ${book.title} del carrito`}
            title="Eliminar"
          >
            <IoTrashOutline aria-hidden="true" />
            {detailed && <span>Eliminar</span>}
          </button>
        )}
      </div>
    </li>
  );
}
