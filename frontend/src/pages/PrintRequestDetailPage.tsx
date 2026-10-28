import { Info } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import PrintRequestSummary from "../components/print/PrintRequestSummary";
import PrintTimeline from "../components/print/PrintTimeline";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import usePrintRequest from "../hooks/usePrintRequest";
import { getErrorMessage } from "../lib/api";
import {
  formatDate,
  formatDateTime,
  formatPrice,
  formatPrintProtocol,
} from "../lib/format";
import { printFileName } from "../lib/printOptions";
import { printStatusInfo } from "../lib/printStatus";
import {
  cancelPrintRequest,
  createPrintCheckout,
} from "../services/printService";
import type { PrintRequestStatus } from "../types/print";
import { useConfirm } from "../contexts/ConfirmContext";

const TITLES: Record<PrintRequestStatus, string> = {
  requested: "Estamos analisando seu arquivo",
  quoted: "Sua cotação está pronta",
  paid: "Pagamento aprovado. Vamos imprimir!",
  in_production: "Sua peça está ganhando forma",
  shipped: "Sua peça está a caminho",
  delivered: "Sua ideia chegou até você",
  canceled: "Impressão cancelada",
};

const cardClass = "rounded-xl border border-line bg-card p-6";

const PrintRequestDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { request, loading, error, refresh } = usePrintRequest(id);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const confirm = useConfirm();

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (err) {
      setMessage(getErrorMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const handlePay = () =>
    run(async () => {
      if (!request) return;
      const session = await createPrintCheckout(request.id);
      if (session.url) window.location.assign(session.url);
      else refresh();
    }, "Não foi possível iniciar o pagamento.");

  const handleCancel = async () => {
    const ok = await confirm({
      title: "Cancelar esta solicitação de impressão?",
      message:
        "Ela é encerrada e não pode ser retomada. Você pode enviar outra quando quiser.",
      confirmLabel: "Cancelar solicitação",
      cancelLabel: "Voltar",
      danger: true,
    });
    if (!ok) return;
    run(async () => {
      if (!request) return;
      await cancelPrintRequest(request.id);
      refresh();
    }, "Não foi possível cancelar a solicitação.");
  };

  if (loading) {
    return (
      <p role="status" className="text-sm text-ink-muted">
        Carregando impressão...
      </p>
    );
  }

  if (error || !request) {
    return (
      <p
        role="alert"
        className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
      >
        {error ?? "Impressão não encontrada."}
      </p>
    );
  }

  const status = printStatusInfo[request.status];
  const canCancel =
    request.status === "requested" || request.status === "quoted";

  return (
    <>
      <div className="flex flex-col gap-3">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          {TITLES[request.status]}
        </h1>
        <p className="text-[15px] text-ink-muted">
          {formatPrintProtocol(request.id, request.createdAt)} •{" "}
          {printFileName(request)} • Solicitada em{" "}
          {formatDate(request.createdAt)}
        </p>
        <div>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
      </div>

      {request.status === "requested" && (
        <Notice
          compact
          icon={<Info size={20} className="text-action" aria-hidden />}
          title="Cotação em preparo"
        >
          A equipe está validando o arquivo e vai enviar o preço final com o
          frete. Nada foi cobrado até agora.
        </Notice>
      )}
      {request.status === "quoted" && request.quotedPriceCents !== null && (
        <Notice
          compact
          icon={<Info size={20} className="text-action" aria-hidden />}
          title="Pague para iniciar a produção"
        >
          Total: {formatPrice(request.quotedPriceCents + request.shippingCents)}
          {request.shippingCents > 0 ? " (impressão + frete)" : ""}. A produção
          começa depois da confirmação do pagamento.
        </Notice>
      )}
      {request.operatorNote && (
        <Notice
          compact
          icon={<Info size={20} className="text-action" aria-hidden />}
          title="Mensagem da equipe"
        >
          {request.operatorNote}
        </Notice>
      )}

      {message && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {message}
        </p>
      )}

      <div className="grid grid-cols-[1fr_340px] items-start gap-6">
        <div className="flex flex-col gap-6">
          {request.status === "canceled" ? (
            <section className={`${cardClass} flex flex-col gap-2`}>
              <h2 className="text-xl font-semibold text-ink">
                Solicitação cancelada
              </h2>
              <p className="text-[13px] text-ink-muted">
                Cancelada em {formatDateTime(request.updatedAt)}.
                {request.paidAt &&
                  !request.refundedAt &&
                  " O estorno do pagamento está em andamento."}
              </p>
            </section>
          ) : (
            <PrintTimeline request={request} />
          )}

          {request.trackingCode && (
            <section className={`${cardClass} flex flex-col gap-3`}>
              <h2 className="text-xl font-semibold text-ink">Rastreio</h2>
              <dl className="flex justify-between text-[13px]">
                <dt className="text-ink-muted">Código de rastreio</dt>
                <dd className="font-semibold text-ink">
                  {request.trackingCode}
                </dd>
              </dl>
            </section>
          )}

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">
              Endereço de entrega
            </h2>
            <p className="text-[13px] whitespace-pre-line text-ink-muted">
              {request.shippingAddress}
            </p>
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <PrintRequestSummary request={request} />

          <section className={`${cardClass} flex flex-col gap-3`}>
            {request.status === "quoted" &&
              request.quotedPriceCents !== null && (
                <Button fullWidth disabled={busy} onClick={handlePay}>
                  {busy
                    ? "Aguarde..."
                    : `Pagar ${formatPrice(request.quotedPriceCents + request.shippingCents)}`}
                </Button>
              )}
            {request.status === "delivered" && (
              <Button
                fullWidth
                onClick={() =>
                  navigate(
                    request.digitalModelId
                      ? `/imprimir?modelo=${request.digitalModelId}`
                      : "/imprimir",
                  )
                }
              >
                Imprimir novamente
              </Button>
            )}
            {canCancel && (
              <Button
                variant="secondary"
                fullWidth
                disabled={busy}
                onClick={handleCancel}
              >
                Cancelar solicitação
              </Button>
            )}
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate("/impressoes")}
            >
              Ver minhas impressões
            </Button>
          </section>
        </aside>
      </div>
    </>
  );
};

export default PrintRequestDetailPage;
