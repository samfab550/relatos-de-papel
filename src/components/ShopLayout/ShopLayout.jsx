import { Outlet } from "react-router";
import "./ShopLayout.css";
import CartPanel from "../CartPanel/CartPanel.jsx";

export default function ShopLayout() {
  return (
    <div className="shop-layout">
      <div className="shop-layout__content">
        <Outlet />
      </div>
      <CartPanel />
    </div>
  );
}
