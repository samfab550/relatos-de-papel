import { useCallback, useEffect, useState } from "react";
import { AuthContext } from "./AuthContext.js";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { api, getToken, setToken, UNAUTHORIZED_EVENT } from "../api/client.js";
import { removeStorage } from "../utils/storage.js";

// Sesión única para toda la aplicación (tienda + panel de administración).
//
// El servidor valida el correo y la contraseña contra la base de datos única
// (data/db.json): el personal está en "usuarios" y los clientes en "contactos".
// Aquí solo guardamos el token y los datos públicos de la cuenta en
// sessionStorage: se recuperan al recargar y se borran al cerrar la pestaña.
// La contraseña no se guarda en ningún sitio (RNF-03).
const SESSION_KEY = "relatos.session.v1";
const LEGACY_ORDERS_KEY = "relatos.newOrders.v1";

export default function AuthProvider({ children }) {
  const [user, setUser] = usePersistentState(SESSION_KEY, null, "session");
  const [orders, setOrders] = useState([]);

  const clearSession = useCallback(() => {
    setToken("");
    setUser(null);
    setOrders([]);
  }, [setUser]);

  // Montaje: borra restos de versiones sin servidor y comprueba que el token
  // guardado sigue siendo válido (el servidor pudo reiniciarse).
  useEffect(() => {
    removeStorage(SESSION_KEY, "local");
    removeStorage(LEGACY_ORDERS_KEY, "local");
    if (!getToken()) {
      setUser(null);
      return;
    }
    api("/me").then(setUser).catch(() => {});
  }, [setUser]);

  // Si cualquier petición devuelve 401, la sesión caducó en el servidor.
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, clearSession);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, clearSession);
  }, [clearSession]);

  const loadOrders = useCallback(async () => {
    if (!getToken()) return setOrders([]);
    try {
      setOrders(await api("/tienda/pedidos"));
    } catch {
      setOrders([]);
    }
  }, []);

  const userEmail = user?.email;
  useEffect(() => {
    if (userEmail) loadOrders();
  }, [userEmail, loadOrders]);

  // Devuelve true si entra, false si las credenciales no son válidas.
  // Lanza un Error con mensaje si la cuenta está deshabilitada, bloqueada o
  // si no hay conexión con el servidor.
  const login = async (email, password) => {
    try {
      const { token, user: sessionUser } = await api("/login", {
        method: "POST",
        body: { correo: email.trim().toLowerCase(), clave: password },
      });
      setToken(token);
      setUser(sessionUser);
      return true;
    } catch (error) {
      if (error.status === 401) return false;
      throw error;
    }
  };

  const logout = () => {
    api("/logout", { method: "POST" }).catch(() => {});
    clearSession();
  };

  // Vuelve a leer la cuenta (por ejemplo, tras cambiar la clave en el panel).
  const refreshUser = useCallback(async () => {
    try {
      setUser(await api("/me"));
    } catch {
      /* el evento 401 ya cierra la sesión */
    }
  }, [setUser]);

  // El servidor comprueba stock y precios, descuenta el stock en la base de
  // datos única y devuelve el pedido guardado.
  const addOrder = async (lines) => {
    if (!user) throw new Error("Inicia sesión para comprar.");
    const order = await api("/tienda/pedidos", {
      method: "POST",
      body: { lines: lines.map(({ bookId, quantity }) => ({ bookId, quantity })) },
    });
    setOrders((current) => [order, ...current]);
    return order;
  };

  const value = {
    user,
    isAdmin: user?.role === "admin",
    orders: user ? orders : [],
    login,
    logout,
    addOrder,
    refreshUser,
    reloadOrders: loadOrders,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
