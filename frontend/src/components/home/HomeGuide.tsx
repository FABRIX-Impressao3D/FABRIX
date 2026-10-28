import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import Container from "../ui/Container";
import guia from "../../assets/home/guia.jpg";

const HomeGuide = () => {
  return (
    <section className="bg-page pb-12 lg:pb-16">
      <Container className="grid items-center gap-8 lg:grid-cols-[560px_1fr] lg:gap-12">
        <img
          src={guia}
          alt="Impressora 3D produzindo um vaso azul"
          loading="lazy"
          className="aspect-560/340 w-full rounded-xl object-cover"
        />

        <div className="flex flex-col items-start gap-5">
          <p className="text-[11px] font-semibold tracking-wide text-action uppercase">
            Entenda os arquivos 3D
          </p>
          <h2 className="text-2xl leading-tight font-bold text-ink sm:text-[32px]">
            O que você recebe ao comprar um modelo digital.
          </h2>
          <p className="text-[15px] text-ink-muted">
            As imagens mostram possíveis impressões. Ao comprar, você recebe o
            modelo digital, não o objeto físico.
          </p>

          <dl className="grid w-full grid-cols-2 gap-4 sm:gap-6">
            <div>
              <dt className="text-sm font-semibold text-ink">
                Arquivo digital
              </dt>
              <dd className="text-[13px] text-ink-muted">
                Baixe o modelo 3D após o pagamento
              </dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-ink">
                Impressão opcional
              </dt>
              <dd className="text-[13px] text-ink-muted">
                Serviço separado do catálogo digital
              </dd>
            </div>
          </dl>

          <Link
            to="/ajuda"
            className="flex items-center gap-1.5 text-[13px] font-semibold text-action"
          >
            Tire suas dúvidas sobre modelos digitais
            <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
      </Container>
    </section>
  );
};

export default HomeGuide;
