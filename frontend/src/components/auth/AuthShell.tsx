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
      <div className="flex">
        <section className="flex min-h-160 w-145 shrink-0 flex-col items-start gap-6.5 rounded-l-[20px] bg-navy p-12">
          <Badge>CRIAR • COMPRAR • VENDER</Badge>

          <h2 className="text-[38px] leading-[1.45] font-bold text-white">
            Boas ideias ,merecem ganhar forma
          </h2>

          <p className="text-[15px] text-ink-on-dark">
            Encontre peças únicas ou transforme sua criatividade em uma loja na
            FABRIX
          </p>

          <img
            src={authHero}
            alt="Peças impressas em 3D: um vado azul e uma luminária"
            className="h-65 w-full rounded-xl object-cover"
          />

          <div className="flex items-center gap-2 text-xs text-ink-on-dark">
            <Box size={20} aria-hidden />
            Feito em camadas. Pensado para você.
          </div>
        </section>

        <section className="flex flex-1 flex-col gap-6 rounded-r-[20px] bg-card p-12">
          <div className="flex flex-col gap-2">
            <h1 className="text-[34px] leading-[1.45] font-bold text-ink">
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
