import { useState } from "react";
import { getErrorMessage } from "../../lib/api";
import { centsToInput, formatPrice, parsePriceToCents } from "../../lib/format";
import {
  adminCancelPrint,
  deliverPrint,
  quotePrint,
  shipPrint,
  startPrintProduction,
} from "../../services/adminService";
import type { AdminPrintRequest } from "../../types/admin";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import TextArea from "../ui/TextArea";
import TextField from "../ui/TextField";
import { useConfirm } from "../../contexts/ConfirmContext";

const cardClass = "rounded-xl border border-line bg-card p-6";

type PrintOperationPanelProps = {
  request: AdminPrintRequest;
  onChanged: (message: string) => void;
};

const PrintOperationPanel = ({
  request,
  onChanged,
}: PrintOperationPanelProps) => {
  const [price, setPrice] = useState(
    centsToInput(request.quotedPriceCents ?? request.estimatedPriceCents),
  );
  const [note, setNote] = useState(request.operatorNote ?? "");
  const [tracking, setTracking] = useState("");
  const [deliveredChecked, setDeliveredChecked] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = useConfirm();

  const run = async (
    action: () => Promise<void>,
    success: string,
    fallback: string,
  ) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      onChanged(success);
    } catch (err) {
      setError(getErrorMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const handleQuote = () => {
    const cents = parsePriceToCents(price);
    if (cents === undefined || cents < 50) {
      setError("Informe um valor de pelo menos R$ 0,50.");
      return;
    }
    run(
      () => quotePrint(request.id, cents, note.trim() || null),
      `Cotação de ${formatPrice(cents)} enviada ao cliente.`,
      "Não foi possível enviar a cotação.",
    );
  };

  const handleShip = () => {
    if (!tracking.trim()) {
      setError("Informe o código de rastreio.");
      return;
    }
    run(
      () => shipPrint(request.id, tracking.trim()),
      "Envio registrado.",
      "Não foi possível registrar o envio.",
    );
  };

  const handleCancel = async () => {
    if (!cancelReason.trim()) {
      setError("Informe o motivo do cancelamento: ele é enviado ao cliente.");
      return;
    }
    const paid = request.status === "paid";
    const ok = await confirm({
      title: paid
        ? "Cancelar e estornar este pedido?"
        : "Cancelar este pedido?",
      message: paid
        ? "O valor pago volta para o cliente pelo Stripe e o pedido não pode ser retomado."
        : "O cliente é avisado com o motivo informado.",
      confirmLabel: paid ? "Cancelar e estornar" : "Cancelar pedido",
      cancelLabel: "Voltar",
      danger: true,
    });
    if (!ok) return;
    run(
      () => adminCancelPrint(request.id, cancelReason.trim()),
      request.status === "paid"
        ? "Pedido cancelado e pagamento estornado."
        : "Pedido cancelado.",
      "Não foi possível cancelar o pedido.",
    );
  };

  const canCancel = ["requested", "quoted", "paid"].includes(request.status);

  return (
    <>
      <section className={`${cardClass} flex flex-col gap-4`}>
        <h2 className="text-xl font-semibold text-ink">
          Registrar atualização
        </h2>

        {(request.status === "requested" || request.status === "quoted") && (
          <>
            <p className="text-[13px] text-ink-muted">
              Estimativa do sistema: {formatPrice(request.estimatedPriceCents)}.
              Inclua o frete no valor final.
            </p>
            <TextField
              label="Valor final (R$) *"
              inputMode="decimal"
              value={price}
              disabled={busy}
              onChange={(event) => setPrice(event.target.value)}
            />
            <TextArea
              label="Mensagem ao cliente"
              rows={4}
              maxLength={1000}
              value={note}
              disabled={busy}
              placeholder="Ex.: arquivo validado; prazo de 3 dias úteis após o pagamento."
              onChange={(event) => setNote(event.target.value)}
            />
            <Button fullWidth disabled={busy} onClick={handleQuote}>
              {request.status === "quoted"
                ? "Atualizar cotação"
                : "Enviar cotação"}
            </Button>
            {request.status === "quoted" && (
              <p className="text-xs text-ink-muted">
                Aguardando o pagamento do cliente. Atualizar a cotação invalida
                o link de pagamento aberto.
              </p>
            )}
          </>
        )}

        {request.status === "paid" && (
          <Button
            fullWidth
            disabled={busy}
            onClick={() =>
              run(
                () => startPrintProduction(request.id),
                "Produção iniciada.",
                "Não foi possível iniciar a produção.",
              )
            }
          >
            Iniciar produção
          </Button>
        )}

        {request.status === "in_production" && (
          <>
            <TextField
              label="Código de rastreio *"
              maxLength={100}
              value={tracking}
              disabled={busy}
              onChange={(event) => setTracking(event.target.value)}
            />
            <Button fullWidth disabled={busy} onClick={handleShip}>
              Registrar envio
            </Button>
          </>
        )}

        {request.status === "shipped" && (
          <>
            <Checkbox
              label="Entrega confirmada pela transportadora."
              checked={deliveredChecked}
              disabled={busy}
              onChange={(event) => setDeliveredChecked(event.target.checked)}
            />
            <Button
              fullWidth
              disabled={busy || !deliveredChecked}
              onClick={() =>
                run(
                  () => deliverPrint(request.id),
                  "Entrega registrada.",
                  "Não foi possível registrar a entrega.",
                )
              }
            >
              Marcar como entregue
            </Button>
          </>
        )}

        {(request.status === "delivered" || request.status === "canceled") && (
          <p className="text-[13px] text-ink-muted">
            Pedido encerrado: não há próximas etapas.
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
          >
            {error}
          </p>
        )}
      </section>

      {canCancel && (
        <section className={`${cardClass} flex flex-col gap-4`}>
          <h2 className="text-xl font-semibold text-ink">Cancelar pedido</h2>
          <TextArea
            label="Motivo (enviado ao cliente) *"
            rows={3}
            maxLength={500}
            value={cancelReason}
            disabled={busy}
            onChange={(event) => setCancelReason(event.target.value)}
          />
          <Button
            variant="secondary"
            fullWidth
            disabled={busy}
            onClick={handleCancel}
          >
            {request.status === "paid"
              ? "Cancelar e estornar"
              : "Cancelar pedido"}
          </Button>
        </section>
      )}
    </>
  );
};

export default PrintOperationPanel;
