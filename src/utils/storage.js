// Dónde se guarda cada dato (decisión del grupo, documento 00 §4):
//   - la sesión         -> sessionStorage: se borra al cerrar la pestaña
//   - todo lo demás     -> localStorage: sobrevive a la recarga
//   - la contraseña     -> en ningún sitio (RNF-03)
//
// El acceso va envuelto en try/catch porque el navegador puede denegarlo
// (modo privado, cuota llena) y en ese caso la app debe seguir funcionando.

const AREAS = {
  local: () => window.localStorage,
  session: () => window.sessionStorage,
};

function getArea(area) {
  const resolve = AREAS[area];
  return resolve ? resolve() : AREAS.local();
}

export function readStorage(key, fallback, area = "local") {
  try {
    const raw = getArea(area).getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value, area = "local") {
  try {
    getArea(area).setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStorage(key, area = "local") {
  try {
    getArea(area).removeItem(key);
    return true;
  } catch {
    return false;
  }
}
