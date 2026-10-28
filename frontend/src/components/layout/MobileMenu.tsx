import {
  Bell,
  Heart,
  LifeBuoy,
  Package,
  Printer,
  Sparkles,
  Store,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, type MouseEvent } from "react";
import { Link } from "react-router";
import { useAuth } from "../../contexts/AuthContext";
import { formatUnreadCount } from "../../lib/unreadNotifications";
import type { Category } from "../../types/catalog";
import Avatar from "../ui/Avatar";
import Badge from "../ui/Badge";
import Logo from "../ui/Logo";

type MobileMenuProps = {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  unreadNotifications: number;
};

type Shortcut = { to: string; label: string; icon: LucideIcon };

const shortcuts: Shortcut[] = [
  { to: "/comunidade", label: "Comunidade", icon: UsersRound },
  { to: "/imprimir", label: "Imprimir meu arquivo", icon: Printer },
  { to: "/impressoes", label: "Minhas impressões", icon: Package },
  { to: "/favoritos", label: "Favoritos", icon: Heart },
  { to: "/vender", label: "Venda na Fabrix", icon: Store },
  { to: "/ajuda", label: "Ajuda e contato", icon: LifeBuoy },
];

const linkClass =
  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-ink hover:bg-page";

// Menu do celular e tablet: as duas barras de navegação do cabeçalho viram
// uma gaveta lateral (<dialog> nativo: foco preso e Esc).
const MobileMenu = ({
  open,
  onClose,
  categories,
  unreadNotifications,
}: MobileMenuProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Clique fora da gaveta (no fundo) ou em qualquer link fecha o menu.
  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    const target = event.target as HTMLElement;
    if (target === event.currentTarget || target.closest("a")) onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-label="Menu"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={handleClick}
      className={[
        "m-0 h-dvh max-h-none w-[85vw] max-w-80 bg-card p-0 text-ink",
        "-translate-x-full transition-[translate,display,overlay] transition-discrete duration-250 ease-out-soft",
        "open:translate-x-0 starting:open:-translate-x-full",
        "backdrop:bg-navy/50 backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-250",
        "open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
      ].join(" ")}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <Logo />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="flex size-10 items-center justify-center rounded-lg text-ink hover:bg-page"
          >
            <X size={22} aria-hidden />
          </button>
        </div>

        <nav
          aria-label="Menu principal"
          className="flex flex-1 flex-col gap-5 overflow-y-auto px-2 py-4"
        >
          {user ? (
            <Link
              viewTransition
              to="/conta"
              className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-page"
            >
              <Avatar name={user.name} url={user.avatarUrl} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-semibold">
                  {user.name}
                </span>
                <span className="text-xs text-action">Minha conta</span>
              </span>
            </Link>
          ) : (
            <div className="flex gap-2 px-3">
              <Link
                viewTransition
                to="/login"
                className="flex h-11 flex-1 items-center justify-center rounded-lg bg-action text-sm font-semibold text-white"
              >
                Entrar
              </Link>
              <Link
                viewTransition
                to="/cadastro"
                className="flex h-11 flex-1 items-center justify-center rounded-lg border border-line text-sm font-semibold text-navy"
              >
                Criar conta
              </Link>
            </div>
          )}

          <section className="flex flex-col gap-1">
            <h2 className="px-3 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
              Explorar
            </h2>
            <Link viewTransition to="/catalogo" className={linkClass}>
              Todas as categorias
            </Link>
            {categories.map((category) => (
              <Link
                key={category.id}
                viewTransition
                to={`/catalogo?categoria=${category.slug}`}
                className={linkClass}
              >
                {category.name}
              </Link>
            ))}
            <Link
              viewTransition
              to="/catalogo?ordem=newest"
              className={linkClass}
            >
              <Sparkles size={16} aria-hidden className="text-action" />
              Novidades
            </Link>
          </section>

          <section className="flex flex-col gap-1 border-t border-line pt-4">
            <h2 className="px-3 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
              Atalhos
            </h2>
            {user && (
              <Link viewTransition to="/notificacoes" className={linkClass}>
                <Bell size={16} aria-hidden className="text-action" />
                Notificações
                {unreadNotifications > 0 && (
                  <Badge className="ml-auto">
                    <span className="sr-only">Não lidas: </span>
                    {formatUnreadCount(unreadNotifications)}
                  </Badge>
                )}
              </Link>
            )}
            {shortcuts.map(({ to, label, icon: Icon }) => (
              <Link key={to} viewTransition to={to} className={linkClass}>
                <Icon size={16} aria-hidden className="text-action" />
                {label}
              </Link>
            ))}
          </section>
        </nav>
      </div>
    </dialog>
  );
};

export default MobileMenu;
