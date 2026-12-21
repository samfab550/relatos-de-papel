// useState que además guarda el valor en el navegador y lo recupera al montar.
//
// El tercer parámetro elige dónde: "local" (por defecto) para los datos que
// deben sobrevivir a la recarga (carrito, catálogo, pedidos) y "session" para
// la sesión, que debe borrarse al cerrar la pestaña (documento 00 §4).

import { useEffect, useRef, useState } from "react";
import { readStorage, writeStorage } from "../utils/storage.js";

export function usePersistentState(key, initialValue, area = "local") {
  const [value, setValue] = useState(() =>
    readStorage(key, typeof initialValue === "function" ? initialValue() : initialValue, area)
  );

  // En el primer render no escribimos: acabamos de leer de ahí, y en
  // desarrollo StrictMode monta dos veces.
  const isFirstRun = useRef(true);

  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    writeStorage(key, value, area);
  }, [key, value, area]);

  return [value, setValue];
}
