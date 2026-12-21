import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { IoArrowForward, IoCartOutline, IoChevronUp } from "react-icons/io5";
import "./CartPanel.css";
import CartItem from "../CartItem/CartItem.jsx";
import { useCart } from "../../hooks/useCart.js";
import { formatPrice } from "../../utils/format.js";

const BODY_ID = "cart-panel-body";

export default function CartPanel() {
  const { items, totalItems, totalPrice, removeFromCart } = useCart();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);

  if (openedAt !== pathname) {
    setOpenedAt(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open]);

  if (items.length === 0) return null;

  const countLabel = `${totalItems} ${totalItems === 1 ? "libro" : "libros"}`;

  return (
    <aside className={`cart-panel${open ? " cart-panel--open" : ""}`} aria-label="Carrito">
      <button
        type="button"
        className="cart-panel__toggle"
        aria-expanded={open}
        aria-controls={BODY_ID}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="cart-panel__toggle-icon" aria-hidden="true">
          <IoCartOutline />
          <span className="cart-panel__count">{totalItems}</span>
        </span>
        <span className="cart-panel__toggle-text">Tu carrito · {countLabel}</span>
        <span className="cart-panel__toggle-total">{formatPrice(totalPrice)}</span>
        <IoChevronUp className="cart-panel__chevron" aria-hidden="true" />
      </button>

      <div className="cart-panel__body" id={BODY_ID}>
        <div className="cart-panel__inner">
          <h2 className="cart-panel__title">
            Tu carrito <span className="cart-panel__title-count">({countLabel})</span>
          </h2>

          <ul className="cart-panel__list">
            {items.map((item) => (
              <CartItem key={item.bookId} item={item} onRemove={removeFromCart} />
            ))}
          </ul>

          <div className="cart-panel__footer">
            <div className="cart-panel__total">
              <span>Total</span>
              <strong>{formatPrice(totalPrice)}</strong>
            </div>
            <div className="cart-panel__actions">
              <Link to="/cart" className="cart-panel__link">
                Ver carrito
              </Link>
              <Link to="/checkout" className="cart-panel__checkout">
                Ir al checkout <IoArrowForward aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
