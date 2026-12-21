import { useContext } from "react";
import { CatalogContext } from "../context/CatalogContext.js";

export function useCatalog() {
    const context = useContext(CatalogContext);
    if (!context) throw new Error("Problemas para obtener el catálogo");
    return context;
}