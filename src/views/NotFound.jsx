// Patrón 404: es el "else" del enrutador (path="*" en App.jsx). Las rutas son
// exactas, así que cualquier URL que no coincida con ninguna acaba aquí.

import { Link } from "react-router";
import { IoArrowBack, IoSearchOutline } from "react-icons/io5";
import "./NotFound.css";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";

export default function NotFound() {
  useDocumentTitle("Página no encontrada");

  return (
    <section className="not-found">
      <p className="not-found__code">404</p>
      <h1 className="not-found__title">Página no encontrada</h1>
      <p className="not-found__text">
        La dirección que has escrito no existe o el libro que buscabas ya no está a la venta.
      </p>

      <div className="not-found__actions">
        <Link to="/" className="not-found__button not-found__button--primary">
          <IoArrowBack aria-hidden="true" /> Volver al inicio
        </Link>
        <Link to="/home" className="not-found__button">
          <IoSearchOutline aria-hidden="true" /> Buscar un libro
        </Link>
      </div>
    </section>
  );
}
