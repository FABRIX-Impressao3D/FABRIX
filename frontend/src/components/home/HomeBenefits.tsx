import { Palette, Sparkles, Store, Truck } from "lucide-react";
import type { ReactNode } from "react";
import Container from "../ui/Container";

type Benefit = { icon: ReactNode; title: string; text: string };

const benefits: Benefit[] = [
  {
    icon: <Sparkles size={26} />,
    title: "Arquivos prontos para imprimir",
    text: "Baixe modelos digitais e imprima quando quiser",
  },
  {
    icon: <Palette size={26} />,
    title: "Acesso rápido",
    text: "Baixe o arquivo após o pagamento",
  },
  {
    icon: <Truck size={26} />,
    title: "Impressão opcional",
    text: "Serviço separado do catálogo digital",
  },
  {
    icon: <Store size={26} />,
    title: "Área do criador",
    text: "Venda seus modelos digitais e acompanhe vendas",
  },
];

const HomeBenefits = () => {
  return (
    <section className="border-b border-line bg-card">
      <Container className="grid gap-5 py-6.5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
        {benefits.map((item) => (
          <div key={item.title} className="flex items-start gap-3">
            <span className="mt-1 shrink-0 text-action" aria-hidden>
              {item.icon}
            </span>
            <div>
              <p className="text-[13px] font-semibold text-ink">{item.title}</p>
              <p className="text-xs text-ink-muted">{item.text}</p>
            </div>
          </div>
        ))}
      </Container>
    </section>
  );
};

export default HomeBenefits;
