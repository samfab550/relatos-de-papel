import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../../hooks/useAuth.js";

// Guardián de rutas: además del path, exige una condición del contexto.
// Sin sesión -> al login, recordando a dónde se quería ir.
// Con sesión pero sin el rol -> fuera, a la portada.
// `replace` evita que "Atrás" devuelva a la ruta protegida.
export default function PrivateRoute({ role }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (role && user.role !== role) return <Navigate to="/" replace />;

  return <Outlet />;
}
