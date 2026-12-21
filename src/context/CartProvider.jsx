import { CartContext } from "./CartContext.js";
import { useCatalog } from "../hooks/useCatalog.js";
import { usePersistentState } from "../hooks/usePersistentState.js";

const CART_KEY = "relatos.cart.v1";

const toBookId = (bookOrId) => (typeof bookOrId === "string" ? bookOrId : bookOrId?.id);

export default function CartProvider({ children }) {
  const { getBook } = useCatalog();
  const [storedLines, setStoredLines] = usePersistentState(CART_KEY, []);

  const items = storedLines
    .map((line) => ({ ...line, book: getBook(line.bookId) }))
    .filter((item) => item.book?.active);

  const lines = items.map((item) => ({ bookId: item.bookId, quantity: item.quantity }));

  const quantityOf = (bookId) => lines.find((line) => line.bookId === bookId)?.quantity ?? 0;

  const addToCart = (bookOrId, quantity = 1) => {
    const bookId = toBookId(bookOrId);
    const book = getBook(bookId);
    if (!book?.active || !Number.isInteger(quantity) || quantity < 1) return false;
    if (quantityOf(bookId) + quantity > book.stock) return false;

    setStoredLines((current) =>
      current.some((line) => line.bookId === bookId)
        ? current.map((line) =>
            line.bookId === bookId ? { ...line, quantity: line.quantity + quantity } : line
          )
        : [...current, { bookId, quantity }]
    );
    return true;
  };

  const updateQuantity = (bookId, quantity) => {
    const book = getBook(bookId);
    if (!book?.active || quantityOf(bookId) === 0) return false;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > book.stock) return false;

    setStoredLines((current) =>
      current.map((line) => (line.bookId === bookId ? { ...line, quantity } : line))
    );
    return true;
  };

  const removeFromCart = (bookId) => {
    setStoredLines((current) => current.filter((line) => line.bookId !== bookId));
  };

  const clearCart = () => setStoredLines([]);

  const stockOf = (bookId) => {
    const book = getBook(bookId);
    if (!book?.active) return 0;
    return Math.max(0, book.stock - quantityOf(bookId));
  };

  const value = {
    lines,
    items,
    totalItems: items.reduce((total, item) => total + item.quantity, 0),
    totalPrice: items.reduce((total, item) => total + item.book.price * item.quantity, 0),
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    stockOf,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
