// Pone el título de la pestaña del navegador y lo deja como estaba al salir.
// Ejemplo de efecto condicional con función de limpieza: se vuelve a ejecutar
// cada vez que cambia el título y deshace lo anterior.

import { useEffect } from "react";

const SUFFIX = "Relatos de Papel";

export function useDocumentTitle(title) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} · ${SUFFIX}` : SUFFIX;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
