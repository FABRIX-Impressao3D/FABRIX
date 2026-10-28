import { RouterProvider } from "react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { router } from "./app/router.tsx";
import AuthProvider from "./contexts/AuthProvider.tsx";
import "./index.css";
import CartProvider from "./contexts/CartProvider.tsx";
import ConfirmProvider from "./contexts/ConfirmProvider.tsx";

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
