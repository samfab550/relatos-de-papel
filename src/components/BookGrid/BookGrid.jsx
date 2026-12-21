import "./BookGrid.css";
import BookCard from "../BookCard/BookCard.jsx";

export default function BookGrid({ books }) {
  return (
    <div className="book-grid-container">
      <ul className="book-grid">
        {books.map((book) => (
          <li key={book.id} className="book-grid__item">
            <BookCard book={book} />
          </li>
        ))}
      </ul>
    </div>
  );
}
