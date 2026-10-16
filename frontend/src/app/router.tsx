import { createBrowserRouter, type Params } from "react-router";
import RequireAuth from "../components/auth/RequireAuth";
import CheckoutLayout from "../layouts/CheckoutLayout";
import MainLayout from "../layouts/MainLayout";
import HomePage from "../pages/HomePage";
import CatalogPage from "../pages/CatalogPage";
import ProductPage from "../pages/ProductPage";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import ForgotPasswordPage from "../pages/ForgotPasswordPage";
import ResetPasswordPage from "../pages/ResetPasswordPage";
import CartPage from "../pages/CartPage";
import OrderPage from "../pages/OrderPage";
import NotFoundPage from "../pages/NotFoundPage";
import CheckoutPage from "../pages/CheckoutPage";
import OrderSuccessPage from "../pages/OrderSuccessPage";
import AccountLayout from "../layouts/AccountLayout";
import AccountPage from "../pages/AccountPage";
import OrdersPage from "../pages/OrdersPage";
import OrderRedirect from "../components/orders/OrderRedirect";
import { formatOrderNumber } from "../lib/format";
import FavoritesPage from "../pages/FavoritesPage";
// + imports de CheckoutPage, OrderPage, OrderSuccessPage, CartPage

export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "catalogo", element: <CatalogPage /> },
      { path: "produto/:id", element: <ProductPage /> },
      { path: "login", element: <LoginPage /> },
      { path: "cadastro", element: <RegisterPage /> },
      { path: "recuperar-senha", element: <ForgotPasswordPage /> },
      { path: "redefinir-senha", element: <ResetPasswordPage /> },
      {
        element: <RequireAuth />,
        children: [
          { path: "carrinho", element: <CartPage /> },
          { path: "pedidos/:id", element: <OrderRedirect /> },
          {
            element: <AccountLayout />,
            children: [
              {
                path: "conta",
                element: <AccountPage />,
                handle: { crumbs: () => [{ label: "Minha conta" }] },
              },
              {
                path: "conta/pedidos",
                element: <OrdersPage />,
                handle: {
                  crumbs: () => [
                    { label: "Minha conta", to: "/conta" },
                    { label: "Meus pedidos" },
                  ],
                },
              },
              {
                path: "conta/pedidos/:id",
                element: <OrderPage />,
                handle: {
                  crumbs: (params: Params) => [
                    { label: "Minha conta", to: "/conta" },
                    { label: "Meus pedidos", to: "/conta/pedidos" },
                    {
                      label: params.id
                        ? formatOrderNumber(params.id)
                        : "Pedido",
                    },
                  ],
                },
              },
              {
                path: "favoritos",
                element: <FavoritesPage />,
                handle: {
                  crumbs: () => [
                    { label: "Minha conta", to: "/conta" },
                    { label: "Favoritos" },
                  ],
                },
              },
            ],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
  {
    element: <CheckoutLayout />,
    children: [
      {
        element: <RequireAuth />,
        children: [
          { path: "checkout", element: <CheckoutPage /> },
          { path: "pedidos/:id/sucesso", element: <OrderSuccessPage /> },
        ],
      },
    ],
  },
]);
