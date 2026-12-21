// Custom hook del formulario de inicio de sesión (HU-02 · RF-02).
//
// Saca del componente la lógica de entrar: estado de carga, error genérico y
// bloqueo por intentos. La vista solo pinta lo que este hook le devuelve, así
// que el día que haya back-end basta con cambiar aquí la llamada a login().

import { useState } from "react";
import { useAuth } from "./useAuth.js";
import { clearFailures, getBlockedUntil, registerFailure } from "../utils/loginAttempts.js";

// Un único mensaje para credenciales malas: no decimos si falla el correo o la
// contraseña, para no revelar qué cuentas existen (RF-02). La comprobación la
// hace el servidor contra la base de datos única (data/db.json).
const GENERIC_ERROR = "Correo o contraseña incorrectos.";

const blockedMessage = (blockedUntil) => {
  const minutes = Math.max(1, Math.ceil((blockedUntil - Date.now()) / 60000));
  return `Demasiados intentos fallidos. Tu cuenta está bloqueada ${minutes} minuto${minutes === 1 ? "" : "s"}.`;
};

export function useLogin() {
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (email, password) => {
    setError("");

    // Si la cuenta está bloqueada ni siquiera comprobamos la contraseña:
    // el criterio dice que no entra "aunque luego ponga la correcta".
    const blockedUntil = getBlockedUntil(email);
    if (blockedUntil) {
      setError(blockedMessage(blockedUntil));
      return false;
    }

    setLoading(true);
    let ok;
    try {
      ok = await login(email, password);
    } catch (serverError) {
      setLoading(false);
      setError(serverError.message);
      return false;
    }
    setLoading(false);

    if (ok) {
      clearFailures(email);
      return true;
    }

    const newBlockedUntil = registerFailure(email);
    setError(newBlockedUntil ? blockedMessage(newBlockedUntil) : GENERIC_ERROR);
    return false;
  };

  return { submit, loading, error, setError };
}
