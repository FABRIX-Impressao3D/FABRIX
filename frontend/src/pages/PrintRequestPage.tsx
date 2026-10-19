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
import type { PrintSource, PrintConfig } from "../types/print";
import PrintConfigStep from "../components/print/PrintConfigStep";
import PrintSummary from "../components/print/PrintSummary";
import usePrintEstimate from "../hooks/usePrintEstimate";
import { DEFAULT_PRINT_CONFIG, isValidQuantity } from "../lib/printOptions";

const STEPS = ["Arquivo", "Configuração", "Revisão", "Acompanhamento"];

const PrintRequestPage = () => {
  const [searchParams] = useSearchParams();
  const { models, loading, error } = usePurchasedModels();

  const [chosen, setChosen] = useState<PrintSource | null>(null);

  // ?modelo=<id> pré-seleciona um modelo comprado (vindo do produto/pedido).
  const preselected = models.find(
    (model) => model.id === searchParams.get("modelo"),
  );
  const source: PrintSource | null =
    chosen ?? (preselected ? { kind: "model", model: preselected } : null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [config, setConfig] = useState<PrintConfig>(DEFAULT_PRINT_CONFIG);

  const updateConfig = (changes: Partial<PrintConfig>) =>
    setConfig((current) => ({ ...current, ...changes }));

  // Só estima a partir do passo 2 e com quantidade válida.
  const {
    estimate,
    loading: estimating,
    error: estimateError,
  } = usePrintEstimate(
    step >= 2 && isValidQuantity(config.quantity)
      ? {
          material: config.material,
          infillPercentage: config.infillPercentage,
          layerHeightMm: config.layerHeightMm,
          quantity: config.quantity,
        }
      : null,
  );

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
            <PrintConfigStep
              source={source}
              config={config}
              onChange={updateConfig}
              onBack={() => setStep(1)}
              onContinue={() => setStep(3)}
            />
          )}

          {step === 3 && (
            <div className="flex flex-col items-start gap-4 rounded-xl border border-line bg-card p-6">
              <h2 className="text-xl font-semibold text-ink">Revisão</h2>
              <p className="text-[13px] text-ink-muted">
                Endereço e envio da solicitação chegam na próxima etapa.
              </p>
              <Button variant="secondary" onClick={() => setStep(2)}>
                Voltar à configuração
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

        {step === 1 ? (
          <PrintSourcePreview source={source} />
        ) : (
          <PrintSummary
            source={source}
            config={config}
            estimate={estimate}
            loading={estimating}
            error={estimateError}
          />
        )}

        <PrintSourcePreview source={source} />
      </div>
    </Container>
  );
};

export default PrintRequestPage;
