import type { ComponentProps, ReactNode } from "react";
import Breadcrumb from "../ui/Breadcrumb";
import Container from "../ui/Container";
import Badge from "../ui/Badge";
import { Box } from "lucide-react";
import authHero from "../../assets/login-hero.jpg";

type AuthShellProps = {
  breadcrumb: ComponentProps<typeof Breadcrumb>["items"];
  title: string;
  subtitle: string;
  children: ReactNode;
};

const AuthShell = ({
  breadcrumb,
  title,
  subtitle,
  children,
}: AuthShellProps) => {
  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb items={breadcrumb} />
      {/* Abaixo de lg o painel ilustrativo some e o formulário vira um
          cartão centralizado. */}
      <div className="flex">
        <section className="hidden min-h-160 shrink-0 flex-col items-start gap-6.5 rounded-l-[20px] bg-navy p-12 lg:flex lg:w-2/5 xl:w-145">
          <Badge>CRIAR • COMPRAR • VENDER</Badge>

          <h2 className="text-[38px] leading-[1.45] font-bold text-white">
            Boas ideias merecem ganhar forma
          </h2>

          <p className="text-[15px] text-ink-on-dark">
            Encontre peças únicas ou transforme sua criatividade em uma loja na
            FABRIX
          </p>

          <img
            src={authHero}
            alt="Peças impressas em 3D: um vaso azul e uma luminária"
            className="h-65 w-full rounded-xl object-cover"
          />

          <div className="flex items-center gap-2 text-xs text-ink-on-dark">
            <Box size={20} aria-hidden />
            Feito em camadas. Pensado para você.
          </div>
        </section>

        <section className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 rounded-[20px] border border-line bg-card p-5 sm:p-10 lg:mx-0 lg:max-w-none lg:rounded-l-none lg:border-0 lg:p-12">
          <div className="flex flex-col gap-2">
            <h1 className="text-[28px] leading-tight font-bold text-ink sm:text-[34px] sm:leading-[1.45]">
              {title}
            </h1>
            <p className="text-[15px] text-ink-muted">{subtitle}</p>
          </div>
          {children}
        </section>
      </div>
    </Container>
  );
};

export default AuthShell;
