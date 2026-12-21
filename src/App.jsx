import { Routes, Route } from "react-router";
import MainLayout from "./components/MainLayout/MainLayout.jsx";
import ShopLayout from "./components/ShopLayout/ShopLayout.jsx";
import PrivateRoute from "./components/PrivateRoute/PrivateRoute.jsx";
import Landing from "./views/Landing.jsx";
import Login from "./views/Login.jsx";
import ForgotPassword from "./views/ForgotPassword.jsx";
import Home from "./views/Home.jsx";
import BookDetail from "./views/BookDetail.jsx";
import Cart from "./views/Cart.jsx";
import Checkout from "./views/Checkout.jsx";
import Profile from "./views/Profile.jsx";
import Admin from "./views/Admin.jsx";
import NotFound from "./views/NotFound.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route path="/" element={<MainLayout />}>
        <Route index element={<Landing />} />

        <Route element={<ShopLayout />}>
          <Route path="home" element={<Home />} />
          <Route path="books/:bookId" element={<BookDetail />} />
        </Route>

        <Route path="cart" element={<Cart />} />

        <Route element={<PrivateRoute />}>
          <Route path="checkout" element={<Checkout />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        {/* /admin abre el panel (ventana modal); /admin/libros, /admin/ventas... abren ese módulo */}
        <Route path="admin" element={<PrivateRoute role="admin" />}>
          <Route index element={<Admin />} />
          <Route path=":section" element={<Admin />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

