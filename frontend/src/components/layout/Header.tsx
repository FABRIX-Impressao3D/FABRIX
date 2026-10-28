import { Heart, ShoppingBag, Store, UserRound } from "lucide-react";
import Container from "../ui/Container";
import Logo from "../ui/Logo";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import Badge from "../ui/Badge";
import SearchField from "../ui/SearchField";
import Avatar from "../ui/Avatar";
import { useAuth } from "../../contexts/AuthContext";
import { useState, type SubmitEvent } from "react";
import { useCart } from "../../contexts/CartContext";
import useCategories from "../../hooks/useCategories";
import {
  formatUnreadCount,
  useUnreadNotifications,
} from "../../lib/unreadNotifications";

const MAX_NAV_CATEGORIES = 5;

const navLinkClass = (active: boolean) =>
  active ? "font-semibold text-action" : "hover:text-action";

const Header = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const firstName = user?.name.split(" ")[0];
  const { itemCount } = useCart();
  // A badge "pula" quando um item entra no carrinho (não quando sai).
  const [prevCount, setPrevCount] = useState(itemCount);
  const [bumps, setBumps] = useState(0);

  if (itemCount !== prevCount) {
    setPrevCount(itemCount);
    if (itemCount > prevCount) setBumps((value) => value + 1);
  }
  const { pathname } = useLocation();
  const categories = useCategories();
  const unreadNotifications = useUnreadNotifications(user?.id);

  // Item ativo da barra: só no catálogo, pelos filtros da URL.
  const onCatalog = pathname === "/catalogo";
  const activeCategory = onCatalog ? searchParams.get("categoria") : null;
  const newestActive =
    onCatalog && !activeCategory && searchParams.get("ordem") === "newest";

  const handleSearch = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const term = String(
      new FormData(event.currentTarget).get("busca") ?? "",
    ).trim();
    navigate(
      term ? `/catalogo?busca=${encodeURIComponent(term)}` : "/catalogo",
      { viewTransition: true },
    );
  };

  return (
    <header className="bg-card [view-transition-name:site-header]">
      <div className="flex h-7.5 items-center justify-center bg-navy text-[11px] text-ink-muted">
        Descubra, compre e venda modelos digitais 3D.
      </div>

      <Container className="flex h-20 items-center gap-9">
        <Logo />
        <form role="search" onSubmit={handleSearch} className="flex-1">
          <SearchField
            key={searchParams.get("busca") ?? ""}
            name="busca"
            defaultValue={searchParams.get("busca") ?? ""}
            aria-label="Buscar produtos"
            placeholder="Busque modelos 3D, criadores ou ideias"
          />
        </form>

        <div className="flex items-center gap-6.5 text-ink">
          <Link
            viewTransition
            to={user ? "/conta" : "/login"}
            className="flex items-center gap-2"
          >
            {user?.avatarUrl ? (
              <Avatar
                name={user.name}
                url={user.avatarUrl}
                className="size-7 text-[10px]"
              />
            ) : (
              <UserRound size={20} aria-hidden />
            )}
            <span className="flex flex-col leading-[1.45]">
              <span className="max-w-35 truncate text-[10px] text-ink-muted">
                {user ? `Olá, ${firstName}` : "Olá, bem-vindo"}
              </span>
              <span className="text-[13px] font-semibold">Minha conta</span>
            </span>
          </Link>

          <Link viewTransition to="/favoritos" aria-label="Favoritos">
            <Heart size={20} />
          </Link>
          <Link
            viewTransition
            to="/carrinho"
            aria-label="Carrinho"
            className="flex items-center gap-1.75"
          >
            <ShoppingBag size={20} />
            {itemCount > 0 && (
              <Badge
                key={bumps}
                className={bumps > 0 ? "animate-bump" : undefined}
              >
                {itemCount}
              </Badge>
            )}
          </Link>
        </div>
      </Container>

      <nav aria-label="Categorias" className="border-b border-line">
        <Container className="flex h-11 items-center justify-between text-[13px] text-ink">
          <ul className="flex min-w-0 items-center gap-7.5 overflow-x-auto whitespace-nowrap">
            <li>
              <Link viewTransition to="/catalogo" className="font-semibold">
                Todas as categorias
              </Link>
            </li>
            {categories.slice(0, MAX_NAV_CATEGORIES).map((category) => {
              const active = activeCategory === category.slug;
              return (
                <li key={category.id}>
                  <Link
                    viewTransition
                    to={`/catalogo?categoria=${category.slug}`}
                    aria-current={active ? "page" : undefined}
                    className={navLinkClass(active)}
                  >
                    {category.name}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link
                viewTransition
                to="/catalogo?ordem=newest"
                aria-current={newestActive ? "page" : undefined}
                className={navLinkClass(newestActive)}
              >
                Novidades
              </Link>
            </li>
            {categories.length > MAX_NAV_CATEGORIES && (
              <li>
                <Link
                  viewTransition
                  to="/catalogo"
                  className="font-semibold text-action"
                >
                  Ver todas
                </Link>
              </li>
            )}
          </ul>
          <Link
            viewTransition
            to="/vender"
            className="flex shrink-0 items-center gap-2 pl-7.5 font-semibold text-action"
          >
            <Store size={16} aria-hidden />
            Venda na Fabrix
          </Link>
        </Container>
      </nav>
      <nav aria-label="Atalhos" className="border-b border-line bg-card">
        <Container className="flex gap-8 py-3.5 text-[13px] font-semibold text-action">
          <Link viewTransition to="/comunidade">
            Comunidade
          </Link>
          <Link viewTransition to="/imprimir">
            Imprimir meu arquivo
          </Link>
          <Link viewTransition to="/impressoes">
            Minhas impressões
          </Link>
          <Link
            viewTransition
            to="/notificacoes"
            aria-label={
              unreadNotifications > 0
                ? `Notificações, ${unreadNotifications} não lidas`
                : undefined
            }
          >
            Notificações
            {unreadNotifications > 0 &&
              ` (${formatUnreadCount(unreadNotifications)})`}
          </Link>
        </Container>
      </nav>
    </header>
  );
};

export default Header;
