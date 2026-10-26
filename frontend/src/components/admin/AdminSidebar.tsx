import {
  ArrowLeft,
  Banknote,
  History,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  PackageCheck,
  ShieldAlert,
  Store,
  Ticket,
  Truck,
  Users,
} from "lucide-react";
import { Link } from "react-router";
import LogoutButton from "../account/LogoutButton";
import SideMenu, { type SideMenuItem } from "../layout/SideMenu";

const items: SideMenuItem[] = [
  { to: "/admin", label: "Visão geral", icon: LayoutDashboard },
  {
    to: "/admin/vendedores",
    label: "Solicitações de vendedores",
    icon: Store,
    end: false,
  },
  {
    to: "/admin/modelos",
    label: "Moderação de modelos",
    icon: PackageCheck,
    end: false,
  },
  { to: "/admin/denuncias", label: "Denúncias", icon: ShieldAlert, end: false },
  { to: "/admin/suporte", label: "Suporte", icon: LifeBuoy, end: false },
  { to: "/admin/usuarios", label: "Usuários", icon: Users, end: false },
  {
    to: "/admin/impressoes",
    label: "Pedidos de impressão",
    icon: Layers,
    end: false,
  },
  { to: "/admin/repasses", label: "Repasses", icon: Banknote, end: false },
  { to: "/admin/cupons", label: "Cupons", icon: Ticket, end: false },
  { to: "/admin/frete", label: "Frete", icon: Truck, end: false },
  { to: "/admin/atividade", label: "Atividade", icon: History, end: false },
];

const AdminSidebar = () => {
  return (
    <SideMenu
      name="Administração Fabrix"
      caption="Equipe de operação"
      items={items}
    >
      <Link to="/" className="flex items-center gap-2 text-action">
        <ArrowLeft size={14} aria-hidden />
        Voltar ao marketplace
      </Link>
      <LogoutButton />
    </SideMenu>
  );
};

export default AdminSidebar;
