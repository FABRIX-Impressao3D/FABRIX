import { Copy, Info } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import Button from "../components/ui/Button";
import Checkbox from "../components/ui/Checkbox";
import Notice from "../components/ui/Notice";
import TextArea from "../components/ui/TextArea";
import useResource from "../hooks/useResource";
import { getErrorMessage } from "../lib/api";
import {
  formatDate,
  formatDateTime,
  formatOrderCode,
  formatPrice,
} from "../lib/format";
import { PIX_LABELS } from "../lib/pixKeyType";
import { createPayout, getPayoutSeller } from "../services/adminService";

const cardClass = "rounded-xl border border-line bg-card p-6";
const PREVIEW_ITEMS = 5;

const loadSeller = (id: string, signal: AbortSignal) =>
  getPayoutSeller(id, signal);

const AdminPayoutRegisterPage = () => {
  const { sellerId = "" } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, refresh } = useResource(
    loadSeller,
    sellerId,
    "Não foi possível carregar o vendedor.",
  );

  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (loading && !data) {
    return (
      <p role="status" className="text-sm text-ink-muted">
        Carregando vendedor...
      </p>
    );
  }

  if (error || !data) {
    return (
      <p
        role="alert"
        className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
      >
        {error ?? "Vendedor não encontrado."}
      </p>
    );
  }

  const amount = formatPrice(data.availableCents);
  const canRegister = Boolean(data.pix) && data.availableCents > 0;
  const shownItems = showAll ? data.items : data.items.slice(0, PREVIEW_ITEMS);
  const lastPayout = data.history[0];

  const handleCopy = async () => {
    if (!data.pix) return;
    try {
      await navigator.clipboard.writeText(data.pix.key);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);

    if (!confirmed) {
      setActionError(`Confirme que já fez o Pix de ${amount}.`);
      return;
    }

    setBusy(true);

    try {
      await createPayout({
        sellerId: data.seller.id,
        expectedAmountCents: data.availableCents,
        note: note.trim() || null,
      });
      navigate("/admin/repasses", {
        state: {
          notice: `Repasse de ${amount} para ${data.seller.name} registrado. O vendedor foi avisado.`,
        },
      });
    } catch (err) {
      setActionError(
        getErrorMessage(err, "Não foi possível registrar o repasse."),
      );
      setConfirmed(false);
      setBusy(false);
      refresh();
    }
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Registrar repasse — {data.seller.name}
        </h1>
        <p className="text-[15px] text-ink-muted">
          Confirme o Pix já enviado. O saldo disponível é zerado e o vendedor é
          notificado.
        </p>
      </div>

      <div className="grid grid-cols-[1fr_380px] items-start gap-6">
        <div className="flex flex-col gap-6">
          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">
              Saldo do vendedor
            </h2>
            <dl className="flex flex-col gap-2 text-[13px]">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Disponível agora</dt>
                <dd className="text-ink">{amount}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Em carência</dt>
                <dd className="text-ink">
                  {formatPrice(data.pendingCents)}
                  {data.nextReleaseAt &&
                    ` • libera a partir de ${formatDate(data.nextReleaseAt)}`}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Itens liberados</dt>
                <dd className="text-ink">
                  {data.items.length}{" "}
                  {data.items.length === 1 ? "item" : "itens"} de{" "}
                  {data.orderCount}{" "}
                  {data.orderCount === 1 ? "pedido" : "pedidos"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Último repasse</dt>
                <dd className="text-ink">
                  {lastPayout
                    ? `${formatDate(lastPayout.paidAt)} • ${formatPrice(lastPayout.amountCents)}`
                    : "Nenhum ainda"}
                </dd>
              </div>
            </dl>
          </section>

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">
              Itens incluídos neste repasse
            </h2>
            {data.items.length === 0 ? (
              <p className="text-[13px] text-ink-muted">
                Nenhum item liberado para este vendedor agora.
              </p>
            ) : (
              <>
                <ul className="flex flex-col gap-2 text-[13px] text-ink-muted">
                  {shownItems.map((item) => (
                    <li key={item.id} className="flex justify-between gap-4">
                      <span>
                        {formatOrderCode(item.orderId)} • {item.title}
                      </span>
                      <span className="text-ink">
                        {formatPrice(item.earningCents)}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-ink-muted">
                  {data.items.length > PREVIEW_ITEMS &&
                    !showAll &&
                    `+ ${data.items.length - PREVIEW_ITEMS} itens • `}
                  valores já descontam a comissão da Fabrix (
                  {data.commissionBps / 100}%)
                </p>
                {data.items.length > PREVIEW_ITEMS && (
                  <button
                    type="button"
                    onClick={() => setShowAll((current) => !current)}
                    className="self-start text-[13px] font-semibold text-action"
                  >
                    {showAll ? "Mostrar menos" : "Ver todos os itens →"}
                  </button>
                )}
              </>
            )}
          </section>

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">
              Histórico de repasses
            </h2>
            {data.history.length === 0 ? (
              <p className="text-[13px] text-ink-muted">
                Nenhum repasse registrado para este vendedor.
              </p>
            ) : (
              <ul className="flex flex-col gap-1.5 text-[13px] text-ink-muted">
                {data.history.map((payout) => (
                  <li key={payout.id}>
                    {formatDateTime(payout.paidAt)} —{" "}
                    {formatPrice(payout.amountCents)}
                    {payout.paidByName &&
                      ` • registrado por ${payout.paidByName}`}
                  </li>
                ))}
              </ul>
            )}
            <Link
              to={`/admin/repasses?aba=historico&vendedor=${data.seller.id}`}
              className="text-[13px] font-semibold text-action"
            >
              Ver histórico completo →
            </Link>
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <form
            onSubmit={handleSubmit}
            className={`${cardClass} flex flex-col gap-4`}
            noValidate
          >
            <h2 className="text-xl font-semibold text-ink">
              Dados da transferência
            </h2>

            <div className="flex flex-col gap-1">
              <p className="text-[13px] font-semibold text-ink">
                Valor do repasse
              </p>
              <p className="rounded-lg border border-line bg-page px-3.5 py-3 text-sm text-ink">
                {amount}
              </p>
            </div>

            <div className="flex flex-col gap-1">
              <p className="text-[13px] font-semibold text-ink">
                Chave Pix{data.pix ? ` (${PIX_LABELS[data.pix.type]})` : ""}
              </p>
              {data.pix ? (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-page px-3.5 py-3">
                  <span className="text-sm break-all text-ink">
                    {data.pix.key}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex shrink-0 items-center gap-1 text-[13px] font-semibold text-action"
                  >
                    <Copy size={14} aria-hidden />
                    {copied ? "Copiada" : "Copiar"}
                  </button>
                </div>
              ) : (
                <p
                  role="note"
                  className="rounded-lg bg-warning-soft px-3.5 py-3 text-[13px] font-semibold text-warning"
                >
                  O vendedor ainda não cadastrou a chave Pix em Recebimentos.
                </p>
              )}
            </div>

            <TextArea
              label="Observação (opcional)"
              rows={4}
              maxLength={500}
              value={note}
              disabled={busy || !canRegister}
              placeholder="Ex.: identificador da transação Pix."
              onChange={(event) => setNote(event.target.value)}
            />

            <Checkbox
              label={`Confirmo que o Pix de ${amount} foi enviado para a chave acima.`}
              checked={confirmed}
              disabled={busy || !canRegister}
              onChange={(event) => setConfirmed(event.target.checked)}
            />

            {actionError && (
              <p
                role="alert"
                className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
              >
                {actionError}
              </p>
            )}

            <Button type="submit" fullWidth disabled={busy || !canRegister}>
              {busy ? "Registrando..." : "Registrar repasse"}
            </Button>
            <Button
              variant="secondary"
              fullWidth
              disabled={busy}
              onClick={() => navigate("/admin/repasses")}
            >
              Cancelar
            </Button>
          </form>

          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="O registro não movimenta dinheiro"
          >
            Ele documenta um Pix já feito. Valor e chave vêm do resumo do
            vendedor e não podem ser alterados aqui.
          </Notice>
        </aside>
      </div>
    </>
  );
};

export default AdminPayoutRegisterPage;
