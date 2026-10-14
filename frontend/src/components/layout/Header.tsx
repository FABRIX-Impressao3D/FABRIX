import { Heart, ShoppingBag, Store, UserRound } from "lucide-react";
import Container from "../ui/Container";
import Logo from "../ui/Logo";
import { Link, useNavigate, useSearchParams } from "react-router";
import Badge from "../ui/Badge";
import SearchField from "../ui/SearchField";
import { useAuth } from "../../contexts/AuthContext";
import type { SubmitEvent } from "react";
import { useCart } from "../../contexts/CartContext";

// TODO: pegar da API
const categories = [
  "Decoração",
  "Organização",
  "Iluminação",
  "Colecionáveis",
  "Novidades",
];

const Header = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const firstName = user?.name.split(" ")[0];
  const { itemCount } = useCart();

  const handleSearch = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const term = String(
      new FormData(event.currentTarget).get("busca") ?? "",
    ).trim();
    navigate(
      term ? `/catalogo?busca=${encodeURIComponent(term)}` : "/catalogo",
    );
  };

  return (
    <header className="bg-card">
      <div className="flex h-7.5 items-center justify-center bg-navy text-[11px] text-ink-muted">
        Ideias que ganham forma. Descubra, compre e venda impressões 3D.
      </div>

      <Container className="flex h-20 items-center gap-9">
        <Logo />
        <form role="search" onSubmit={handleSearch} className="flex-1">
          <SearchField
            key={searchParams.get("busca") ?? ""}
            name="busca"
            defaultValue={searchParams.get("busca") ?? ""}
            aria-label="Buscar produtos"
            placeholder="Busque produtos, materiais ou ideias"
          />
        </form>

        <div className="flex items-center gap-6.5 text-ink">
          <Link
            to={user ? "/conta" : "/login"}
            className="flex items-center gap-2"
          >
            <UserRound size={20} aria-hidden />
            <span className="flex flex-col leading-[1.45]">
              <span className="max-w-35 truncate text-[10px] text-ink-muted">
                {user ? `Olá, ${firstName}` : "Olá, bem-vindo"}
              </span>
              <span className="text-[13px] font-semibold">Minha conta</span>
            </span>
          </Link>

          <Link to="/favoritos" aria-label="Favoritos">
            <Heart size={20} />
          </Link>
          <Link
            to="/carrinho"
            aria-label="Carrinho"
            className="flex items-center gap-1.75"
          >
            <ShoppingBag size={20} />
            {itemCount > 0 && <Badge>{itemCount}</Badge>}
          </Link>
        </div>
      </Container>

      <nav aria-label="Categorias" className="border-b border-line">
        <Container className="flex h-11 items-center justify-between text-[13px] text-ink">
          <ul className="flex items-center gap-7.5">
            <li>
              <Link to="/catalogo" className="font-semibold">
                Todas as categorias
              </Link>
            </li>
            {categories.map((name) => (
              <li key={name}>
                <Link to="/catalogo">{name}</Link>
              </li>
            ))}
          </ul>
          <Link
            to="/vender"
            className="flex items-center gap-2 font-semibold text-action"
          >
            <Store size={16} aria-hidden />
            Venda na Fabrix
          </Link>
        </Container>
      </nav>
      <nav aria-label="Atalhos" className="border-b border-line bg-card">
        <Container className="flex gap-8 py-3.5 text-[13px] font-semibold text-action">
          <Link to="/comunidade">Comunidade</Link>
          <Link to="/imprimir">Imprimir meu arquivo</Link>
          <Link to="/impressoes">Minhas impressões</Link>
          <Link to="/notificacoes">Notificações</Link>
        </Container>
      </nav>
    </header>
  );
};

export default Header;
