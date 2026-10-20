import { Info } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import CheckoutSteps from "../components/checkout/CheckoutSteps";
import PrintConfigStep from "../components/print/PrintConfigStep";
import PrintFileStep from "../components/print/PrintFileStep";
import PrintRequestSent from "../components/print/PrintRequestSent";
import PrintReviewStep from "../components/print/PrintReviewStep";
import PrintSourcePreview from "../components/print/PrintSourcePreview";
import PrintSummary from "../components/print/PrintSummary";
import Breadcrumb from "../components/ui/Breadcrumb";
import Container from "../components/ui/Container";
import Notice from "../components/ui/Notice";
import { useAuth } from "../contexts/AuthContext";
import usePrintEstimate from "../hooks/usePrintEstimate";
import usePurchasedModels from "../hooks/usePurchasedModels";
import { formatPhone } from "../lib/format";
import {
  DEFAULT_PRINT_CONFIG,
  EMPTY_ADDRESS,
  isValidQuantity,
  isValidScale,
  scalePayload,
} from "../lib/printOptions";
import type {
  PrintConfig,
  PrintRequest,
  PrintSource,
  ShippingAddress,
  ShippingQuote,
} from "../types/print";

const STEPS = ["Arquivo", "Configuração", "Revisão", "Acompanhamento"];

const PrintRequestPage = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { models, loading, error } = usePurchasedModels();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [chosen, setChosen] = useState<PrintSource | null>(null);
  const [config, setConfig] = useState<PrintConfig>(DEFAULT_PRINT_CONFIG);
  const [created, setCreated] = useState<PrintRequest | null>(null);
  const [shipping, setShipping] = useState<ShippingQuote | null>(null);
  const [address, setAddress] = useState<ShippingAddress>(() => ({
    ...EMPTY_ADDRESS,
    recipient: user?.name ?? "",
    phone: formatPhone(user?.phone ?? ""),
  }));

  // ?modelo=<id> pré-seleciona um modelo comprado (vindo do produto/pedido).
  const preselected = models.find(
    (model) => model.id === searchParams.get("modelo"),
  );
  const source: PrintSource | null =
    chosen ?? (preselected ? { kind: "model", model: preselected } : null);

  // Só estima a partir do passo 2 e com quantidade válida.
  const {
    estimate,
    loading: estimating,
    error: estimateError,
    scaleAvailable,
  } = usePrintEstimate(
    step >= 2 && source && isValidQuantity(config.quantity) && isValidScale(config)
      ? {
          material: config.material,
          infillPercentage: config.infillPercentage,
          layerHeightMm: config.layerHeightMm,
          quantity: config.quantity,
          ...(source.kind === "model"
            ? { digitalModelId: source.model.id }
            : { customFileKey: source.fileKey }),
          ...scalePayload(config),
        }
      : null,
  );

  const updateConfig = (changes: Partial<PrintConfig>) =>
    setConfig((current) => ({ ...current, ...changes }));

  const updateAddress = (changes: Partial<ShippingAddress>) =>
    setAddress((current) => ({ ...current, ...changes }));

  const handleCreated = (request: PrintRequest) => {
    setCreated(request);
    setStep(4);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Recomeça o assistente (o endereço fica, para a próxima impressão).
  const handleNew = () => {
    setCreated(null);
    setChosen(null);
    setConfig(DEFAULT_PRINT_CONFIG);
    setStep(1);
  };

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
              estimate={estimate}
              estimateError={estimateError}
              scaleAvailable={scaleAvailable}
            />
          )}

          {step === 3 && source && (
            <PrintReviewStep
              source={source}
              config={config}
              address={address}
              onAddressChange={updateAddress}
              onEditConfig={() => setStep(2)}
              onCreated={handleCreated}
              onShippingChange={setShipping}
            />
          )}

          {step === 4 && created && (
            <PrintRequestSent request={created} onNew={handleNew} />
          )}

          {step <= 2 && (
            <Notice
              compact
              icon={<Info size={20} className="text-action" aria-hidden />}
              title="Serviço opcional e separado da compra digital"
            >
              A equipe faz o orçamento depois que você enviar a solicitação; o
              pagamento só é liberado depois dele.
            </Notice>
          )}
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
            shipping={step === 3 ? shipping : null}
          />
        )}
      </div>
    </Container>
  );
};

export default PrintRequestPage;
