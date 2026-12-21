import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import AuthProvider from "./context/AuthProvider.jsx";
import CatalogProvider from "./context/CatalogProvider.jsx";
import CartProvider from "./context/CartProvider.jsx";
import AdminPanelProvider from "./context/AdminPanelProvider.jsx";
import App from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <CatalogProvider>
          <CartProvider>
            <AdminPanelProvider>
              <App />
            </AdminPanelProvider>
          </CartProvider>
        </CatalogProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
