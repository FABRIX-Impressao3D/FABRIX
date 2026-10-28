import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router";
import Button from "../ui/Button";
import colecao from "../../assets/home/colecao.jpg";

const HomeCollectionBanner = () => {
  const navigate = useNavigate();

  return (
    <section className="grid items-center gap-6 rounded-2xl bg-blue-soft p-5 sm:p-8 lg:grid-cols-[560px_1fr] lg:gap-10">
      <img
        src={colecao}
        alt="Mesa de trabalho decorada com peças impressas em 3D"
        loading="lazy"
        className="aspect-560/300 w-full rounded-xl object-cover"
      />

      <div className="flex flex-col items-start gap-5">
        <p className="text-[11px] font-semibold tracking-wide text-action uppercase">
          Coleção • Modelos 3D
        </p>
        <h2 className="text-2xl leading-tight font-bold text-ink sm:text-[32px]">
          Arquivos prontos para baixar e imprimir.
        </h2>
        <p className="text-[15px] text-ink-muted">
          Encontre modelos digitais para decoração, organização, iluminação e
          colecionáveis. Baixe o arquivo e imprima quando quiser.
        </p>
        <Button
          icon={<ArrowRight size={16} aria-hidden />}
          onClick={() => navigate("/catalogo")}
        >
          Descobrir a coleção
        </Button>
      </div>
    </section>
  );
};

export default HomeCollectionBanner;
