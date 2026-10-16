import { Navigate, Outlet } from "react-router";
import { useAuth } from "../../contexts/AuthContext";

// Usado dentro de <RequireAuth />: só deixa passar vendedor autorizado.
const RequireSeller = () => {
  const { user } = useAuth();

  if (!user?.sellerAuthorized) return <Navigate to="/vender" replace />;

  return <Outlet />;
};

export default RequireSeller;
