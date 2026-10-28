import { Link } from "react-router";
import Container from "../ui/Container";
import Logo from "../ui/Logo";

const links = [
  { to: "/ajuda", label: "Ajuda e contato" },
  { to: "/vender", label: "Venda na Fabrix" },
  { to: "/privacidade", label: "Privacidade" },
  { to: "/termos", label: "Termos de uso" },
];

const Footer = () => {
  return (
    <footer className="bg-navy">
      <Container className="flex flex-col gap-5 py-8">
        <div className="flex items-center justify-between">
          <Logo tone="light" />
          <ul className="flex items-center gap-4 text-[13px] text-ink-on-dark">
            {links.map((link, index) => (
              <li key={link.to} className="flex items-center gap-4">
                {index > 0 && <span aria-hidden>•</span>}
                <Link viewTransition to={link.to}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="h-px bg-line-on-dark" />

        <p className="text-[11px] text-ink-on-dark-muted">
          &copy; 2026 Fabrix • Projeto acadêmico demonstrativo. Produtos, lojas,
          pedidos, valores e condições são fictícios.
        </p>
      </Container>
    </footer>
  );
};

export default Footer;
