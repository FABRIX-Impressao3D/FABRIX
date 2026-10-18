import { Info } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import CheckoutSteps from "../components/checkout/CheckoutSteps";
import PrintFileStep from "../components/print/PrintFileStep";
import PrintSourcePreview from "../components/print/PrintSourcePreview";
import Breadcrumb from "../components/ui/Breadcrumb";
import Button from "../components/ui/Button";
import Container from "../components/ui/Container";
import Notice from "../components/ui/Notice";
import usePurchasedModels from "../hooks/usePurchasedModels";
import type { PrintSource } from "../types/print";

const STEPS = ["Arquivo", "Configuração", "Revisão", "Acompanhamento"];

const PrintRequestPage = () => {
  const [searchParams] = useSearchParams();
  const { models, loading, error } = usePurchasedModels();

  const [step, setStep] = useState<1 | 2>(1);
  const [chosen, setChosen] = useState<PrintSource | null>(null);

  // ?modelo=<id> pré-seleciona um modelo comprado (vindo do produto/pedido).
  const preselected = models.find(
    (model) => model.id === searchParams.get("modelo"),
  );
  const source: PrintSource | null =
    chosen ?? (preselected ? { kind: "model", model: preselected } : null);

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb
        items={[
          { label: "Início", to: "/" },
          { label: "Imprimir meu arquivo" },
        ]}
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Solicitar impressão 3D (serviço opcional)
        </h1>
        <p className="text-[15px] text-ink-muted">
          Escolha um modelo adquirido na sua conta ou envie um arquivo próprio
          com direitos para impressão. O orçamento, o pagamento e a entrega
          física são separados da compra do modelo digital.
        </p>
      </div>

      <CheckoutSteps current={step} steps={STEPS} label="Etapas da impressão" />

      {error && (
        <p role="alert" className="text-[13px] font-semibold text-warning">
          {error}
        </p>
      )}

      <div className="grid grid-cols-[1fr_380px] items-start gap-6">
        <div className="flex flex-col gap-6">
          {step === 1 && (
            <PrintFileStep
              models={models}
              loadingModels={loading}
              source={source}
              onChange={setChosen}
              onContinue={() => setStep(2)}
            />
          )}

          {step === 2 && (
            <div className="flex flex-col items-start gap-4 rounded-xl border border-line bg-card p-6">
              <h2 className="text-xl font-semibold text-ink">Configuração</h2>
              <p className="text-[13px] text-ink-muted">
                Material, cor e quantidade chegam na próxima etapa.
              </p>
              <Button variant="secondary" onClick={() => setStep(1)}>
                Voltar ao arquivo
              </Button>
            </div>
          )}

          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="Serviço opcional e separado da compra digital"
          >
            A equipe faz o orçamento depois que você enviar a solicitação; o
            pagamento só é liberado depois dele.
          </Notice>
        </div>

        <PrintSourcePreview source={source} />
      </div>
    </Container>
  );
};

export default PrintRequestPage;
