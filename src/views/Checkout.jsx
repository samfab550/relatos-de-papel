import { useState } from "react";
import { Link, useNavigate } from "react-router";
import "./Checkout.css";
import { useAuth } from "../hooks/useAuth.js";
import { useCart } from "../hooks/useCart.js";
import { useCatalog } from "../hooks/useCatalog.js";
import { formatPrice } from "../utils/format.js";
import { calculateTotals } from "../utils/order.js";

export default function Checkout() {
  const { items, clearCart } = useCart();
  const { user, addOrder } = useAuth();
  const { discountStock } = useCatalog();
  const navigate = useNavigate();
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");

  const lines = items.map(({ bookId, quantity, book }) => ({
    bookId,
    title: book.title,
    author: book.author,
    unitPrice: book.price,
    quantity,
  }));
  const { subtotal, taxes, total } = calculateTotals(lines);

  // El servidor vuelve a comprobar stock y precios, guarda el pedido en la
  // base de datos única y descuenta el stock (lo verá también el panel).
  const handlePay = async () => {
    if (lines.length === 0 || paying) return;
    setPaying(true);
    setPayError("");
    try {
      const order = await addOrder(lines);
      discountStock(order.lines);
      window.alert(`¡Pedido realizado!\n\nNº de pedido: ${order.id}\nTotal pagado: ${formatPrice(order.total)}`);
      clearCart();
      navigate("/home");
    } catch (error) {
      setPayError(error.message || "No se pudo completar el pedido.");
    } finally {
      setPaying(false);
    }
  };

  if (items.length === 0) {
    return (
      <section className="checkout-page">
        <h1>Comprar</h1>
        <p>No tienes libros para comprar.</p>
        <div className="button-container">
          <Link to="/cart" className="pay-button">
            Volver al carrito
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="checkout-page">
      <h1>Comprar</h1>
      <p>
        Detalle de tu compra · comprando como <strong>{user.name}</strong>
      </p>
      <div className="payment-table-wrapper">
        <table className="payment-table">
          <thead>
            <tr>
              <th scope="col">Libro</th>
              <th scope="col">Cantidad</th>
              <th scope="col">Valor</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map(({ bookId, quantity, book }) => (
              <tr key={bookId}>
                <td>{book.title}</td>
                <td>{quantity}</td>
                <td>{formatPrice(book.price)}</td>
                <td>{formatPrice(book.price * quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="payment-totals">
        <p>Subtotal: {formatPrice(subtotal)}</p>
        <p>Impuestos (IVA 15%): {formatPrice(taxes)}</p>
        <h2>Total: {formatPrice(total)}</h2>
      </div>
      {payError && (
        <p className="checkout-page__error" role="alert">
          {payError}
        </p>
      )}
      <div className="button-container">
        <button className="pay-button" type="button" onClick={handlePay} disabled={paying}>
          {paying ? "Procesando…" : "Pagar"}
        </button>
      </div>
    </section>
  );
}
