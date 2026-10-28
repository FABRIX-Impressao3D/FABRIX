import { Outlet } from "react-router";
import CheckoutHeader from "../components/layout/CheckoutHeader";
import Footer from "../components/layout/Footer";
import useRouteTitle from "../hooks/useRouteTitle";

const CheckoutLayout = () => {
  useRouteTitle();

  return (
    <div className="flex min-h-screen flex-col">
      <CheckoutHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default CheckoutLayout;
