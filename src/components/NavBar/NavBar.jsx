// Menú común a toda la tienda. Lo que muestra depende del contexto de sesión:
//   invitado -> Catálogo e "Iniciar sesión"
//   lector   -> "Hola, {nombre}", "Mi perfil" y "Cerrar sesión"
//   admin    -> además, "Panel": abre el área administrativa en una ventana
//               modal (sin volver a iniciar sesión)
// Todo con <Link>/<NavLink>: nunca <a href>, que recargaría la página y
// perdería el estado en memoria.

import { startTransition } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import {
  IoCartOutline,
  IoLogInOutline,
  IoLogOutOutline,
  IoPersonCircleOutline,
  IoShieldCheckmarkOutline,
} from "react-icons/io5";
import "./NavBar.css";
import { useAuth } from "../../hooks/useAuth.js";
import { useCart } from "../../hooks/useCart.js";
import { useAdminPanel } from "../../hooks/useAdminPanel.js";

export default function NavBar() {
  const { totalItems } = useCart();
  const { user, isAdmin, logout } = useAuth();
  const { isOpen, openPanel } = useAdminPanel();
  const navigate = useNavigate();

  const cartLabel = `Carrito: ${totalItems} ${totalItems === 1 ? "libro" : "libros"}`;
  const firstName = user?.name.split(" ")[0];

  // Primero salimos de la ruta (puede ser protegida, como /admin) y luego se
  // cierra la sesión; si no, PrivateRoute mandaría al login.
  const handleLogout = () => {
    navigate("/", { replace: true });
    startTransition(() => logout());
  };

  return (
    <header className="navbar">
      <Link to="/" className="navbar__logo">
        Relatos de Papel
      </Link>

      <nav className="navbar__menu" aria-label="Menú principal">
        <NavLink to="/" end className="navbar__link">
          Inicio
        </NavLink>
        <NavLink to="/home" className="navbar__link">
          Catálogo
        </NavLink>
        {isAdmin && (
          <button
            type="button"
            className="navbar__link navbar__link--admin navbar__panel"
            onClick={() => openPanel()}
            aria-haspopup="dialog"
            aria-expanded={isOpen}
          >
            <IoShieldCheckmarkOutline aria-hidden="true" /> Panel
          </button>
        )}
      </nav>

      <div className="navbar__actions">
        {user ? (
          <>
            <span className="navbar__greeting">Hola, {firstName}</span>
            <NavLink to="/profile" className="navbar__account" aria-label={`Mi perfil (${user.name})`}>
              <IoPersonCircleOutline aria-hidden="true" />
              <span className="navbar__account-text">Mi perfil</span>
            </NavLink>
            <button
              type="button"
              className="navbar__logout"
              onClick={handleLogout}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <IoLogOutOutline aria-hidden="true" />
              <span className="navbar__account-text">Cerrar sesión</span>
            </button>
          </>
        ) : (
          <NavLink to="/login" className="navbar__account">
            <IoLogInOutline aria-hidden="true" />
            <span className="navbar__account-text">Iniciar sesión</span>
          </NavLink>
        )}

        <Link to="/cart" className="navbar__cart" aria-label={cartLabel} title={cartLabel}>
          <IoCartOutline aria-hidden="true" />
          {totalItems > 0 && (
            <span className="navbar__badge" aria-hidden="true">
              {totalItems}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
