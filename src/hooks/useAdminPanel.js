import { useContext } from "react";
import { AdminPanelContext } from "../context/AdminPanelContext.js";

// { isOpen, section, openPanel(section?), closePanel }
export function useAdminPanel() {
  const context = useContext(AdminPanelContext);
  if (!context) throw new Error("Falta AdminPanelProvider");
  return context;
}
