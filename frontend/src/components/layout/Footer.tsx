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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Logo tone="light" />
          {/* No celular os links viram uma grade de duas colunas, sem os
              separadores (que sobrariam no início da segunda linha). */}
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px] text-ink-on-dark sm:flex sm:items-center">
            {links.map((link, index) => (
              <li key={link.to} className="flex items-center gap-4">
                {index > 0 && (
                  <span aria-hidden className="hidden sm:inline">
                    •
                  </span>
                )}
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
