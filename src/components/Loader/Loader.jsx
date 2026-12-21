import "./Loader.css";

export default function Loader({ message = "Cargando…" }) {
  return (
    <div className="loader" role="status" aria-live="polite">
      <span className="loader__spinner" aria-hidden="true" />
      <p className="loader__message">{message}</p>
    </div>
  );
}
