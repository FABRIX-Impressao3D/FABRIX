import { Store, Upload, LayoutDashboard, Users } from "lucide-react";
import { useNavigate } from "react-router";
import Button from "../ui/Button";
import Container from "../ui/Container";

const perks = [
  {
    icon: <Upload size={22} />,
    title: "Publique seus modelos digitais",
    text: "Adicione descrição, preço e prévia para facilitar a descoberta.",
  },
  {
    icon: <LayoutDashboard size={22} />,
    title: "Acompanhe vendas e portfólio",
    text: "Tenha tudo sob controle em uma única área do criador.",
  },
  {
    icon: <Users size={22} />,
    title: "Chegue a mais compradores",
    text: "Seu modelo digital faz parte do catálogo do marketplace.",
  },
];

const HomeSellCta = () => {
  const navigate = useNavigate();

  return (
    <section className="bg-navy">
      <Container className="grid items-center gap-8 py-10 lg:grid-cols-[1fr_430px] lg:gap-16 lg:py-13">
        <div className="flex flex-col items-start gap-5">
          <p className="text-[11px] font-semibold tracking-wide text-action-on-dark uppercase">
            Para quem cria modelos digitais
          </p>
          <h2 className="text-[28px] leading-tight font-semibold text-white sm:text-[36px]">
            Venda seus arquivos digitais e monetize seu portfólio.
          </h2>
          <p className="max-w-198.5 text-[15px] text-ink-on-dark">
            Cadastre seus modelos, defina preço, acompanhe vendas e permita que
            compradores baixem seus arquivos após o pagamento.
          </p>
          <Button
            icon={<Store size={16} aria-hidden />}
            onClick={() => navigate("/vender")}
          >
            Começar a vender
          </Button>
        </div>

        <ul className="flex flex-col gap-5">
          {perks.map((perk) => (
            <li key={perk.title} className="flex items-start gap-3">
              <span className="mt-0.5 shrink-0 text-action-on-dark" aria-hidden>
                {perk.icon}
              </span>
              <div>
                <p className="text-sm font-semibold text-white">{perk.title}</p>
                <p className="text-xs text-ink-on-dark-muted">{perk.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
};

export default HomeSellCta;
