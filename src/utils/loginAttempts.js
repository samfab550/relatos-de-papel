// Bloqueo de la cuenta por intentos fallidos (HU-02 · RF-02).
//
// 5 fallos dentro de una ventana de 15 minutos bloquean la cuenta otros 15
// minutos, aunque después se escriba la contraseña correcta. Los intentos van
// en localStorage para que sobrevivan a la recarga.
//
// Ojo: esto es una SIMULACIÓN. Cualquiera puede borrar el localStorage desde
// las herramientas del desarrollador y saltárselo. El bloqueo de verdad lo
// hará el servidor en la Actividad 2.

import { readStorage, writeStorage } from "./storage.js";

const ATTEMPTS_KEY = "relatos.loginAttempts.v1";

export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60 * 1000;
export const BLOCK_MS = 15 * 60 * 1000;

const normalizeEmail = (email) => String(email ?? "").trim().toLowerCase();

const readAll = () => readStorage(ATTEMPTS_KEY, {});

/** Devuelve el instante en que termina el bloqueo, o 0 si la cuenta no lo está. */
export function getBlockedUntil(email, now = Date.now()) {
  const entry = readAll()[normalizeEmail(email)];
  const blockedUntil = entry?.blockedUntil ?? 0;
  return blockedUntil > now ? blockedUntil : 0;
}

/** Apunta un fallo y devuelve el fin del bloqueo si este fallo lo ha provocado. */
export function registerFailure(email, now = Date.now()) {
  const key = normalizeEmail(email);
  const all = readAll();
  const recent = (all[key]?.fails ?? []).filter((time) => now - time < WINDOW_MS);
  const fails = [...recent, now];
  const blockedUntil = fails.length >= MAX_FAILURES ? now + BLOCK_MS : 0;

  all[key] = { fails, blockedUntil };
  writeStorage(ATTEMPTS_KEY, all);
  return blockedUntil;
}

/** Un inicio de sesión correcto borra el historial de fallos de esa cuenta. */
export function clearFailures(email) {
  const key = normalizeEmail(email);
  const all = readAll();
  if (!(key in all)) return;
  delete all[key];
  writeStorage(ATTEMPTS_KEY, all);
}
