import { IoAdd, IoRemove } from "react-icons/io5";
import "./QuantitySelector.css";

export default function QuantitySelector({ value, onChange, min = 1, max, label = "Cantidad", disabled = false }) {
  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && value < max;

  return (
    <div className="quantity-selector" role="group" aria-label={label}>
      <button
        type="button"
        className="quantity-selector__button"
        onClick={() => onChange(value - 1)}
        disabled={!canDecrease}
        aria-label="Quitar una unidad"
      >
        <IoRemove aria-hidden="true" />
      </button>
      <output className="quantity-selector__value" aria-live="polite">
        {value}
      </output>
      <button
        type="button"
        className="quantity-selector__button"
        onClick={() => onChange(value + 1)}
        disabled={!canIncrease}
        aria-label="Añadir una unidad"
      >
        <IoAdd aria-hidden="true" />
      </button>
    </div>
  );
}
