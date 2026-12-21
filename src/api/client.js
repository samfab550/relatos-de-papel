// Cliente HTTP único de la aplicación: lo usan la tienda y el panel de administración.
//
// El token de sesión va en sessionStorage (se borra al cerrar la pestaña) y se
// envía en cada petición. Si el servidor responde 401 con un token puesto, la
// sesión caducó: se borra y se avisa con el evento "relatos:unauthorized" para
// que AuthProvider cierre la sesión en la interfaz.

import { readStorage, removeStorage, writeStorage } from "../utils/storage.js";

const TOKEN_KEY = "relatos.token.v1";
export const UNAUTHORIZED_EVENT = "relatos:unauthorized";

export const getToken = () => readStorage(TOKEN_KEY, "", "session");
export const setToken = (token) =>
  token ? writeStorage(TOKEN_KEY, token, "session") : removeStorage(TOKEN_KEY, "session");

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = "GET", body } = {}) {
  const token = getToken();
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("No se pudo conectar con el servidor.", 0);
  }

  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && token && path !== "/login") {
    setToken("");
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  }
  if (!response.ok) throw new ApiError(data.error || `Error ${response.status}`, response.status);
  return data;
}
