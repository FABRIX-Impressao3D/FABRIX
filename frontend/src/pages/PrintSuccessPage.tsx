import { Check } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import CheckoutSteps from "../components/checkout/CheckoutSteps";
import PrintRequestSummary from "../components/print/PrintRequestSummary";
import Breadcrumb from "../components/ui/Breadcrumb";
import Button from "../components/ui/Button";
import Container from "../components/ui/Container";
import usePrintRequest from "../hooks/usePrintRequest";
import { formatPrintProtocol } from "../lib/format";

const STEPS = ["Arquivo", "Configuração", "Revisão", "Acompanhamento"];

const PrintSuccessPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { request, loading, error, exhausted } = usePrintRequest(id, true);

  const confirmed =
    request && request.status !== "quoted" && request.status !== "requested";
  const waiting = loading || (request?.status === "quoted" && !exhausted);

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb
        items={[
          { label: "Início", to: "/" },
          { label: "Minhas impressões", to: "/impressoes" },
          { label: "Pagamento" },
        ]}
      />

      <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
        {confirmed
          ? "Sua impressão está confirmada"
          : "Confirmando seu pagamento"}
      </h1>

      <CheckoutSteps current={4} steps={STEPS} label="Etapas da impressão" />

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      {waiting && (
        <p role="status" className="text-[15px] text-ink-muted">
          Aguardando a confirmação do Stripe. Isso leva só alguns segundos...
        </p>
      )}

      {exhausted && !confirmed && (
        <p
          role="status"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          O pagamento ainda está sendo processado. Acompanhe a confirmação em
          “Minhas impressões”.
        </p>
      )}

      {request && (
        <div className="grid grid-cols-[1fr_340px] items-start gap-6">
          <section className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6">
            {confirmed && (
              <span className="flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
                <Check size={26} aria-hidden />
              </span>
            )}
            <h2 className="text-[26px] leading-[1.3] font-bold text-ink">
              {confirmed
                ? "Pagamento aprovado. Vamos imprimir!"
                : "Pagamento em processamento"}
            </h2>
            <p className="text-[15px] text-ink-muted">
              Pedido {formatPrintProtocol(request.id, request.createdAt)}.
              Acompanhe a produção e o envio em “Minhas impressões”.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => navigate(`/impressoes/${request.id}`)}>
                Acompanhar impressão
              </Button>
              <Button
                variant="secondary"
                onClick={() => navigate("/impressoes")}
              >
                Ver minhas impressões
              </Button>
            </div>
          </section>

          <PrintRequestSummary request={request} />
        </div>
      )}
    </Container>
  );
};

export default PrintSuccessPage;
