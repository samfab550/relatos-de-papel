import "./ReviewList.css";
import StarRating from "../StarRating/StarRating.jsx";
import { formatDate } from "../../utils/format.js";

export default function ReviewList({ reviews = [] }) {
  if (reviews.length === 0) {
    return <p className="review-list__empty">Todavía no hay reseñas de este libro.</p>;
  }

  const sorted = reviews.toSorted((a, b) => b.date.localeCompare(a.date));

  return (
    <ul className="review-list">
      {sorted.map((review) => (
        <li key={review.id} className="review-list__item">
          <div className="review-list__header">
            <span className="review-list__user">{review.user}</span>
            <StarRating rating={review.rating} showValue={false} />
          </div>
          <p className="review-list__comment">{review.comment}</p>
          <time className="review-list__date" dateTime={review.date}>
            {formatDate(review.date)}
          </time>
        </li>
      ))}
    </ul>
  );
}
