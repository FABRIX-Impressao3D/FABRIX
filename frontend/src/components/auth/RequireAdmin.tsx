import { Navigate, Outlet } from "react-router";
import { useAuth } from "../../contexts/AuthContext";

// Usado dentro de <RequireAuth />: só deixa passar administrador.
const RequireAdmin = () => {
  const { user } = useAuth();

  if (!user?.isAdmin) return <Navigate to="/" replace />;

  return <Outlet />;
};

export default RequireAdmin;