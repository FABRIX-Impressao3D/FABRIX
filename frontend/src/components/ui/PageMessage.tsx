import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import Breadcrumb from "./Breadcrumb";
import Container from "./Container";

type PageMessageProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  actions: ReactNode;
  children?: ReactNode;
};

// Página com uma mensagem só (endereço inexistente, erro inesperado).
const PageMessage = ({
  icon: Icon,
  title,
  description,
  actions,
  children,
}: PageMessageProps) => (
  <Container className="flex flex-col gap-7 pt-9 pb-16">
    <Breadcrumb items={[{ label: "Início", to: "/" }, { label: title }]} />

    <section className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 rounded-xl border border-line bg-card px-8 py-12 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-blue-soft text-action">
        <Icon size={28} aria-hidden />
      </span>
      <h1 className="text-[32px] leading-[1.2] font-bold text-ink">{title}</h1>
      <p className="text-[15px] text-ink-muted">{description}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">{actions}</div>
      {children}
    </section>
  </Container>
);

export default PageMessage;
