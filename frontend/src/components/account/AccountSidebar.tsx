import { Heart, Package, UserRound } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router";
import { useAuth } from "../../contexts/AuthContext";

const items = [
  { to: "/conta", label: "Perfil e endereços", icon: UserRound, end: true },
  { to: "/conta/pedidos", label: "Meus pedidos", icon: Package, end: false },
  { to: "/favoritos", label: "Favoritos", icon: Heart, end: true },
];

const getInitials = (name: string): string =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

const AccountSidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <aside className="flex w-60 shrink-0 flex-col gap-3 rounded-xl border border-line bg-card p-4">
      <div className="flex items-center gap-3 border-b border-line pb-4">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-soft text-sm font-semibold text-action"
        >
          {getInitials(user.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
          <p className="text-[11px] text-ink-muted">Minha conta</p>
        </div>
      </div>

      <nav aria-label="Conta">
        <ul className="flex flex-col gap-1">
          {items.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex h-11 items-center gap-3 rounded-lg px-3 text-[13px] font-semibold ${
                    isActive
                      ? "bg-blue-soft text-action"
                      : "text-ink hover:bg-page"
                  }`
                }
              >
                <Icon size={18} aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-col gap-2 border-t border-line pt-4 text-[13px]">
        {user.sellerAuthorized && (
          <Link to="/vendedor" className="text-action">
            Abrir painel do vendedor →
          </Link>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="self-start text-ink-muted hover:text-ink"
        >
          Sair da conta
        </button>
      </div>
    </aside>
  );
};

export default AccountSidebar;
