import { useNavigate } from "react-router";
import { useAuth } from "../../contexts/AuthContext";

const LogoutButton = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="self-start text-ink-muted hover:text-ink"
    >
      Sair da conta
    </button>
  );
};

export default LogoutButton;
