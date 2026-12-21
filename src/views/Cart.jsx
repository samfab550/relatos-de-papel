import { Link } from "react-router";
import "./Cart.css";
import CartItem from "../components/CartItem/CartItem.jsx";
import { useCart } from "../hooks/useCart.js";
import { formatPrice } from "../utils/format.js";

export default function Cart() {
  const { items, totalItems, totalPrice, updateQuantity, removeFromCart } = useCart();

  if (items.length === 0) {
    return (
      <section className="cart">
        <h1 className="cart__title">Tu carrito</h1>
        <div className="cart__empty">
          <p>Tu carrito está vacío.</p>
          <Link to="/home" className="cart__button">
            Explorar el catálogo
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="cart">
      <h1 className="cart__title">Tu carrito</h1>

      <div className="cart__layout">
        <ul className="cart__lines">
          {items.map((item) => (
            <CartItem
              key={item.bookId}
              item={item}
              variant="detailed"
              onQuantityChange={updateQuantity}
              onRemove={removeFromCart}
            />
          ))}
        </ul>

        <aside className="cart__summary" aria-label="Resumen del carrito">
          <div className="cart__summary-row">
            <span>
              {totalItems} {totalItems === 1 ? "libro" : "libros"}
            </span>
            <span className="cart__total">{formatPrice(totalPrice)}</span>
          </div>
          <Link to="/checkout" className="cart__button">
            Confirmar tu compra
          </Link>
          <Link to="/home" className="cart__link">
            Seguir comprando
          </Link>
        </aside>
      </div>
    </section>
  );
}
