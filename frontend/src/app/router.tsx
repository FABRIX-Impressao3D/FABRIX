import { createBrowserRouter } from "react-router";
import MainLayout from "../layouts/MainLayout";
import HomePage from "../pages/HomePage";
import CatalogPage from "../pages/CatalogPage";
import NotFoundPage from "../pages/NotFoundPage";
import LoginPage from "../pages/LoginPage";
import AuthShell from "../components/auth/AuthShell";

export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: "catalogo",
        element: <CatalogPage />,
      },
      {
        path: "login",
        element: <LoginPage />,
      },
      {
        path: "cadastro",
        element: <AuthShell breadcrumb={[]} title="Cadastro" subtitle="Crie sua conta"><p>po</p></AuthShell>,
      },
      {
        path: "*",
        element: <NotFoundPage />,
      },
    ],
  },
]);
