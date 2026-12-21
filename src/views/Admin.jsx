import { useEffect } from "react";
import { useParams } from "react-router";
import { useAdminPanel } from "../hooks/useAdminPanel.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";

// /admin y /admin/:section (libros, ventas, pedidos, cupones...) abren el panel
// de administración como ventana modal sobre la tienda. PrivateRoute ya exige
// sesión de personal, así que aquí no se vuelve a pedir usuario ni clave.
export default function Admin() {
  const { section = "" } = useParams();
  const { isOpen, openPanel } = useAdminPanel();
  useDocumentTitle("Administración");

  useEffect(() => {
    openPanel(section);
    // Solo al entrar en la ruta o cambiar de sección.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

  return (
    <section className="admin-launch">
      <h1>Administración</h1>
      <p>El panel de administración se abre en una ventana sobre la tienda.</p>
      {!isOpen && (
        <button type="button" className="admin-launch__button" onClick={() => openPanel(section)}>
          Abrir el panel
        </button>
      )}
    </section>
  );
}
