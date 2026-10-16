import { Navigate, useLocation, useParams } from "react-router";

// Mantém válidas as URLs antigas (/pedidos/:id), como a do cancelamento do Stripe.
const OrderRedirect = () => {
  const { id } = useParams();
  const location = useLocation();

  return (
    <Navigate to={`/conta/pedidos/${id}`} replace state={location.state} />
  );
};

export default OrderRedirect;
