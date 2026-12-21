import { useContext } from "react";
import { CartContext } from "../context/CartContext.js";

export function useCart() {
    const context = useContext(CartContext);
    if (!context) throw new Error("Problemas para obtener el carrito");
    return context;
}