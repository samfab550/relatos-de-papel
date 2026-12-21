import { useContext } from "react";
import { AuthContext } from "../context/AuthContext.js";

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error("Usuario no autenticado");
    return context;
}