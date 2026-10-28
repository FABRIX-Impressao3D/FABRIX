import { useNavigate } from "react-router";
import Container from "../ui/Container";
import Button from "../ui/Button";
import { ArrowRight, Layers, Store } from "lucide-react";
import heroImage from "../../assets/home/hero.jpg";

const HomeHero = () => {
  const navigate = useNavigate();

  return (
    <section className="bg-navy">
      <Container className="grid items-center gap-17 py-14 lg:grid-cols-[555px_1fr]">
        <div className="flex flex-col gap-6">
          <p className="animate-fade-up text-[11px] font-semibold tracking-wide text-action-on-dark uppercase">
            Modelos digitais 3D para imprimir
          </p>

          <h1 className="animate-fade-up text-[56px] leading-[1.15] font-semibold text-white [animation-delay:60ms]">
            Baixe modelo digitais e imprima quando quiser.
          </h1>

          <p className="animate-fade-up text-base text-ink-on-dark [animation-delay:120ms]">
            Descubra arquivos 3D prontos para impressão, compre o modelo digital
            e acesse o arquivo após o pagamento. A impressão é um serviço
            opcional, separado do catálogo.
          </p>

          <div className="flex animate-fade-up flex-wrap items-center gap-4 [animation-delay:180ms]">
            <Button
              icon={<ArrowRight size={16} aria-hidden />}
              onClick={() => navigate("/catalogo", { viewTransition: true })}
            >
              Explorar modelos
            </Button>
            <Button
              variant="secondary"
              icon={<Store size={16} aria-hidden />}
              onClick={() => navigate("/vender", { viewTransition: true })}
            >
              Quero vender
            </Button>
          </div>

          <p className="flex animate-fade-up items-center gap-2.5 text-xs text-ink-on-dark-muted [animation-delay:240ms]">
            <Layers size={16} className="text-action-on-dark" aria-hidden />
            Arquivos digitais • acesso rápido após pagamento
          </p>
        </div>

        <figure className="relative animate-fade-up overflow-hidden rounded-2xl [animation-delay:150ms]">
          <img
            src={heroImage}
            alt="Vasos, luminária e suporte de celular impressos em 3D"
            className="aspect-675/460 w-full object-cover"
          />
          <figcaption className="absolute bottom-6 left-6 rounded-xl bg-card px-4 py-3 shadow-lg">
            <span className="block text-[11px] text-ink-muted">
              Arquivos digitais prontos
            </span>
            <span className="block text-sm font-semibold text-ink">
              Coleção para imprimir em casa ou na sua comunidade
            </span>
          </figcaption>
        </figure>
      </Container>
    </section>
  );
};
export default HomeHero;
