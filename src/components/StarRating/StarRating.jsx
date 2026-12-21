import { IoStar } from "react-icons/io5";
import "./StarRating.css";

function Stars({ max }) {
  return Array.from({ length: max }, (_, index) => <IoStar key={index} aria-hidden="true" />);
}

export default function StarRating({ rating = 0, max = 5, showValue = true, variant = "full" }) {
  const isCompact = variant === "compact";

  if (!rating) {
    return isCompact ? null : <span className="star-rating star-rating--empty">Sin valoraciones</span>;
  }

  if (isCompact) {
    return (
      <span className="star-rating star-rating--compact" role="img" aria-label={`Valoración: ${rating.toFixed(1)} de ${max}`}>
        <IoStar className="star-rating__icon" aria-hidden="true" />
        <span className="star-rating__value" aria-hidden="true">
          {rating.toFixed(1)}
        </span>
      </span>
    );
  }

  const percent = Math.min(100, Math.max(0, (rating / max) * 100));

  return (
    <span className="star-rating" role="img" aria-label={`Valoración: ${rating.toFixed(1)} de ${max}`}>
      <span className="star-rating__stars" aria-hidden="true">
        <span className="star-rating__base">
          <Stars max={max} />
        </span>
        <span className="star-rating__fill" style={{ width: `${percent}%` }}>
          <Stars max={max} />
        </span>
      </span>
      {showValue && (
        <span className="star-rating__value" aria-hidden="true">
          {rating.toFixed(1)}
        </span>
      )}
    </span>
  );
}
