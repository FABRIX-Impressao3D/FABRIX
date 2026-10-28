import {
  ArrowLeft,
  LayoutDashboard,
  PlusCircle,
  Store,
  Package,
  Receipt,
  Wallet,
} from "lucide-react";
import { Link } from "react-router";
import { useAuth } from "../../contexts/AuthContext";
import LogoutButton from "../account/LogoutButton";
import SideMenu, { type SideMenuItem } from "../layout/SideMenu";

const items: SideMenuItem[] = [
  { to: "/vendedor", label: "Visão geral", icon: LayoutDashboard },
  { to: "/vendedor/modelos", label: "Meus modelos", icon: Package, end: false },
  { to: "/vendedor/novo-modelo", label: "Adicionar modelo", icon: PlusCircle },
  { to: "/vendedor/vitrine", label: "Minha vitrine", icon: Store },
  { to: "/vendedor/vendas", label: "Vendas", icon: Receipt },
  { to: "/vendedor/recebimentos", label: "Recebimentos", icon: Wallet },
];

const SellerSidebar = () => {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <SideMenu
      name={user.name}
      avatarUrl={user.avatarUrl}
      caption="Área do vendedor"
      items={items}
    >
      <Link to="/" className="flex items-center gap-2 text-action">
        <ArrowLeft size={14} aria-hidden />
        Voltar para compras
      </Link>
      <LogoutButton />
    </SideMenu>
  );
};

export default SellerSidebar;
