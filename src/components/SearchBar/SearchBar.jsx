import { useId } from "react";
import { IoCloseOutline, IoSearchOutline } from "react-icons/io5";
import "./SearchBar.css";

export default function SearchBar({
  value,
  onChange,
  onClear,
  label = "Buscar libros por título",
  placeholder = `${label}…`,
}) {
  const inputId = useId();

  return (
    <form className="search-bar" role="search" onSubmit={(event) => event.preventDefault()}>
      <label htmlFor={inputId} className="search-bar__label">
        {label}
      </label>
      <IoSearchOutline className="search-bar__icon" aria-hidden="true" />
      <input
        id={inputId}
        className="search-bar__input"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
      />
      {value && onClear && (
        <button type="button" className="search-bar__clear" onClick={onClear} aria-label="Borrar búsqueda">
          <IoCloseOutline aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
