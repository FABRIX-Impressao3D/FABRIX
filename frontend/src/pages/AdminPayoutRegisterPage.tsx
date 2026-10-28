import { Info } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import RegisterPayoutForm from "../components/admin/RegisterPayoutForm";
import Notice from "../components/ui/Notice";
import useResource from "../hooks/useResource";
import { formatDate, formatDateTime, formatPrice } from "../lib/format";
import { pixReminderLink, sellerLabel } from "../lib/payouts";
import { getPayoutSummary, listAdminPayouts } from "../services/adminService";

const cardClass = "rounded-xl border border-line bg-card p-6";

// O resumo já tem saldo, carência e chave; o histórico traz os últimos repasses.
const loadSeller = async (sellerId: string, signal: AbortSignal) => {
  const [rows, history] = await Promise.all([
    getPayoutSummary(signal),
    listAdminPayouts(sellerId, 1, 5, signal),
  ]);
  return {
    row: rows.find((item) => item.sellerId === sellerId) ?? null,
    history: history.items,
  };
};

const AdminPayoutRegisterPage = () => {
  const { sellerId = "" } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, refresh } = useResource(
    loadSeller,
    sellerId,
    "Não foi possível carregar o saldo do vendedor.",
  );
  const [notice, setNotice] = useState<string | null>(null);

  if (loading && !data) {
    return (
      <p role="status" className="text-sm text-ink-muted">
        Carregando saldo...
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

  const { row, history } = data;
  const last = history[0];
  const name = row ? sellerLabel(row) : (last?.seller?.name ?? "Vendedor");

  const balanceRows: [string, string][] = row
    ? [
        ["Disponível agora", formatPrice(row.availableCents)],
        [
          "Em carência",
          row.pendingCents > 0 && row.nextReleaseAt
            ? `${formatPrice(row.pendingCents)} • próxima liberação em ${formatDate(row.nextReleaseAt)}`
            : formatPrice(row.pendingCents),
        ],
        [
          "Itens liberados",
          `${row.availableItems} ${row.availableItems === 1 ? "item" : "itens"} de ${row.availableOrders} ${row.availableOrders === 1 ? "pedido" : "pedidos"}`,
        ],
        [
          "Último repasse",
          last
            ? `${formatDate(last.paidAt)} • ${formatPrice(last.amountCents)}`
            : "Nenhum ainda",
        ],
      ]
    : [];

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Registrar repasse — {name}
        </h1>
        <p className="text-[15px] text-ink-muted">
          Confirme o Pix já enviado. O saldo disponível é zerado e o vendedor é
          notificado.
        </p>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-success-soft px-4 py-3 text-[13px] font-semibold text-success"
        >
          {notice}{" "}
          <Link to="/admin/repasses" className="underline">
            Voltar para repasses
          </Link>
        </p>
      )}

      <div className="grid grid-cols-[1fr_380px] items-start gap-6">
        <div className="flex flex-col gap-6">
          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">
              Saldo do vendedor
            </h2>
            {row ? (
              <dl className="flex flex-col gap-3 text-[13px]">
                {balanceRows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4">
                    <dt className="text-ink-muted">{label}</dt>
                    <dd className="text-right text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-[13px] text-ink-muted">
                Este vendedor não tem saldo a repassar no momento.
              </p>
            )}
            <p className="text-xs text-ink-muted">
              Os valores já descontam a comissão da Fabrix.
            </p>
          </section>

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">
              Histórico de repasses
            </h2>
            {history.length === 0 ? (
              <p className="text-[13px] text-ink-muted">
                Nenhum repasse registrado para este vendedor.
              </p>
            ) : (
              <ol className="flex flex-col gap-1.5 text-[13px] text-ink-muted">
                {history.map((payout) => (
                  <li key={payout.id}>
                    {formatDateTime(payout.paidAt)} —{" "}
                    {formatPrice(payout.amountCents)} • {payout.itemCount}{" "}
                    {payout.itemCount === 1 ? "venda" : "vendas"}
                  </li>
                ))}
              </ol>
            )}
            <Link
              to={`/admin/repasses?aba=historico&vendedor=${sellerId}`}
              className="text-[13px] font-semibold text-action"
            >
              Ver histórico completo →
            </Link>
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          {row && row.availableCents > 0 && row.pixKey ? (
            <RegisterPayoutForm
              key={`${row.sellerId}-${row.availableCents}`}
              row={row}
              onRegistered={(message) => {
                setNotice(message);
                refresh();
              }}
              onRefresh={refresh}
              onCancel={() => navigate("/admin/repasses")}
            />
          ) : (
            <section className={`${cardClass} flex flex-col gap-3`}>
              <h2 className="text-xl font-semibold text-ink">
                Dados da transferência
              </h2>
              {row && row.availableCents > 0 ? (
                <>
                  <p className="text-[13px] text-ink-muted">
                    Há saldo liberado, mas o vendedor ainda não cadastrou a
                    chave Pix.
                  </p>
                  <a
                    href={pixReminderLink(row)}
                    className="text-[13px] font-semibold text-action"
                  >
                    Lembrar vendedor por e-mail →
                  </a>
                </>
              ) : (
                <p className="text-[13px] text-ink-muted">
                  Nada a registrar agora: o saldo é liberado ao fim da carência
                  de cada venda.
                </p>
              )}
            </section>
          )}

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
