import { lazy, Suspense, useState } from "react";
import { AdminPanelContext } from "./AdminPanelContext.js";
import { useAuth } from "../hooks/useAuth.js";
import { useCatalog } from "../hooks/useCatalog.js";

// El panel de administración (antes la app "relatos-admin") se abre como una
// ventana modal sobre la tienda. No tiene login propio: usa la sesión de la
// tienda y solo existe para cuentas del personal (isAdmin). Se carga bajo
// demanda para que los lectores no descarguen su código.
const AdminPanel = lazy(() => import("../admin/AdminPanel.js"));

export default function AdminPanelProvider({ children }) {
  const { isAdmin, user, refreshUser, reloadOrders } = useAuth();
  const { reload } = useCatalog();
  const [section, setSection] = useState(null); // null = cerrado; "" = resumen

  const openPanel = (initialSection = "") => {
    if (isAdmin) setSection(initialSection);
  };

  // Al cerrar, la tienda relee la base de datos para mostrar lo que se cambió
  // en el panel (precios, stock, portadas, reseñas aprobadas, pedidos).
  const closePanel = () => {
    setSection(null);
    reload();
    reloadOrders();
  };

  const isOpen = isAdmin && section !== null;
  const value = { isOpen, section, openPanel, closePanel };

  return (
    <AdminPanelContext.Provider value={value}>
      {children}
      {isOpen && (
        <Suspense fallback={<div className="admin-panel-loading" role="status">Abriendo el panel…</div>}>
          <AdminPanel user={user} initialSection={section} onClose={closePanel} onUserChange={refreshUser} />
        </Suspense>
      )}
    </AdminPanelContext.Provider>
  );
}
