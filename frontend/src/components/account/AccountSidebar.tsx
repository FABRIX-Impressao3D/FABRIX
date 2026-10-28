import {
  Ban,
  Bell,
  Heart,
  Layers,
  MessagesSquare,
  Package,
  ShieldAlert,
  UserRound,
} from "lucide-react";
import { Link } from "react-router";
import { useAuth } from "../../contexts/AuthContext";
import SideMenu, { type SideMenuItem } from "../layout/SideMenu";
import LogoutButton from "./LogoutButton";

const items: SideMenuItem[] = [
  { to: "/conta", label: "Perfil e endereços", icon: UserRound },
  { to: "/conta/pedidos", label: "Meus pedidos", icon: Package, end: false },
  { to: "/favoritos", label: "Favoritos", icon: Heart },
  { to: "/impressoes", label: "Minhas impressões", icon: Layers, end: false },
  { to: "/notificacoes", label: "Notificações", icon: Bell },
  { to: "/mensagens", label: "Mensagens", icon: MessagesSquare, end: false },
  {
    to: "/denuncias",
    label: "Minhas denúncias",
    icon: ShieldAlert,
    end: false,
  },
  { to: "/conta/bloqueados", label: "Usuários bloqueados", icon: Ban },
];

const AccountSidebar = () => {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <SideMenu
      name={user.name}
      avatarUrl={user.avatarUrl}
      caption="Minha conta"
      items={items}
    >
      {user.sellerAuthorized && (
        <Link to="/vendedor" className="text-action">
          Abrir painel do vendedor →
        </Link>
      )}
      {user.isAdmin && (
        <Link to="/admin" className="text-action">
          Abrir administração →
        </Link>
      )}
      <LogoutButton />
    </SideMenu>
  );
};

export default AccountSidebar;
