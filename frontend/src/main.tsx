import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { router } from "../src/app/router.tsx";
import AuthProvider from "./contexts/AuthProvider.tsx";
import CartProvider from "./contexts/CartProvider.tsx";
import ConfirmProvider from "./contexts/ConfirmProvider.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <CartProvider>
        <ConfirmProvider>
          <RouterProvider router={router} />
        </ConfirmProvider>
      </CartProvider>
    </AuthProvider>
  </StrictMode>,
);
