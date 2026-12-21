import { startTransition } from "react";
import { Link, useNavigate } from "react-router";
import { IoBagHandleOutline, IoLogOutOutline, IoSettingsOutline } from "react-icons/io5";
import "./Profile.css";
import { useAuth } from "../hooks/useAuth.js";
import { roleLabelOf } from "../utils/roles.js";
import { useAdminPanel } from "../hooks/useAdminPanel.js";
import { formatDate, formatDateTime, formatPrice } from "../utils/format.js";

const LAST_ORDERS = 5;

const initialsOf = (name) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

export default function Profile() {
  const { user, isAdmin, orders, logout } = useAuth();
  const { openPanel } = useAdminPanel();
  const navigate = useNavigate();
  const lastOrders = orders.slice(0, LAST_ORDERS);

  const handleLogout = () => {
    navigate("/");
    startTransition(() => logout());
  };

  return (
    <section className="profile">
      <header className="profile__header">
        <span className="profile__avatar" aria-hidden="true">
          {initialsOf(user.name)}
        </span>
        <div className="profile__identity">
          <h1 className="profile__name">{user.name}</h1>
          <p className="profile__email">{user.email}</p>
          <span className={`profile__role profile__role--${user.role}`}>{roleLabelOf(user)}</span>
        </div>
        <div className="profile__header-actions">
          {isAdmin && (
            <button type="button" className="profile__button" onClick={() => openPanel()}>
              <IoSettingsOutline aria-hidden="true" /> Panel
            </button>
          )}
          <button type="button" className="profile__button" onClick={handleLogout}>
            <IoLogOutOutline aria-hidden="true" /> Cerrar sesión
          </button>
        </div>
      </header>

      <div className="profile__layout">
        <section className="profile__card" aria-labelledby="profile-data-title">
          <h2 id="profile-data-title" className="profile__section-title">
            Datos del perfil
          </h2>
          <dl className="profile__data">
            <div>
              <dt>Nombre</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Correo</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Teléfono</dt>
              <dd>{user.phone}</dd>
            </div>
            <div>
              <dt>Dirección</dt>
              <dd>{user.address}</dd>
            </div>
            <div>
              <dt>Cliente desde</dt>
              <dd>{formatDate(user.memberSince)}</dd>
            </div>
          </dl>
        </section>

        <section className="profile__card" aria-labelledby="profile-orders-title">
          <div className="profile__orders-header">
            <h2 id="profile-orders-title" className="profile__section-title">
              Últimos pedidos
            </h2>
            {orders.length > 0 && (
              <span className="profile__orders-count">
                {lastOrders.length} de {orders.length}
              </span>
            )}
          </div>

          {lastOrders.length === 0 ? (
            <div className="profile__empty">
              <IoBagHandleOutline className="profile__empty-icon" aria-hidden="true" />
              <p>Aún no has hecho ningún pedido.</p>
              <Link to="/home" className="profile__link">
                Explorar el catálogo
              </Link>
            </div>
          ) : (
            <ol className="profile__orders">
              {lastOrders.map((order) => {
                const units = order.lines.reduce((sum, line) => sum + line.quantity, 0);
                return (
                  <li key={order.id} className="profile__order">
                    <div className="profile__order-top">
                      <span className="profile__order-id">{order.id}</span>
                      <span className="profile__order-status">{order.status}</span>
                    </div>
                    <time className="profile__order-date" dateTime={order.date}>
                      {formatDateTime(order.date)}
                    </time>
                    <ul className="profile__order-lines">
                      {order.lines.map((line) => (
                        <li key={line.bookId}>
                          <Link to={`/books/${line.bookId}`}>{line.title}</Link>
                          <span>× {line.quantity}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="profile__order-bottom">
                      <span>
                        {units} {units === 1 ? "libro" : "libros"}
                      </span>
                      <strong>{formatPrice(order.total)}</strong>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    </section>
  );
}
