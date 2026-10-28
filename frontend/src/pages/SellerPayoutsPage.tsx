import { useSearchParams } from "react-router";
import PayoutSettingsForm from "../components/seller/PayoutSettingsForm";
import { PIX_LABELS } from "../lib/pixKeyType";
import Pagination from "../components/ui/Pagination";
import usePagedResource from "../hooks/usePagedResource";
import usePayoutSettings from "../hooks/usePayoutSettings";
import useSellerBalance from "../hooks/useSellerBalance";
import { formatDate, formatPrice } from "../lib/format";
import { getPayouts } from "../services/sellerService";
import type { Payout } from "../types/seller";
import TableSkeleton from "../components/ui/TableSkeleton";

const PAGE_SIZE = 10;

const parsePage = (value: string | null): number => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
};

const cardClass = "rounded-xl border border-line bg-card p-6";

const SellerPayoutsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get("pagina"));

  const { balance, error: balanceError } = useSellerBalance();
  const {
    settings,
    loading: settingsLoading,
    error: settingsError,
  } = usePayoutSettings();
  const { data, loading, error } = usePagedResource<Payout>(
    getPayouts,
    page,
    PAGE_SIZE,
    "Não foi possível carregar seus repasses.",
  );

  const goToPage = (next: number) => {
    setSearchParams(next === 1 ? {} : { pagina: String(next) });
  };

  const problem = balanceError ?? settingsError ?? error;

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Recebimentos
        </h1>
        <p className="text-[15px] text-ink-muted">
          Acompanhe seu saldo, configure o Pix e veja os repasses já feitos.
        </p>
      </div>

      {problem && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {problem}
        </p>
      )}

      {balance && (
        <section aria-label="Saldos" className="grid grid-cols-3 gap-4">
          {[
            {
              label: "Saldo disponível",
              value: balance.availableCents,
              hint: "Pronto para o próximo repasse",
            },
            {
              label: "A liberar",
              value: balance.pendingCents,
              hint: "Aguardando o prazo de liberação",
            },
            {
              label: "Já repassado",
              value: balance.paidOutCents,
              hint: `Total ganho: ${formatPrice(balance.totalEarnedCents)}`,
            },
          ].map((card) => (
            <div
              key={card.label}
              className={`${cardClass} flex flex-col gap-3`}
            >
              <p className="text-[13px] text-ink-muted">{card.label}</p>
              <p className="text-[28px] leading-none font-bold text-ink">
                {formatPrice(card.value)}
              </p>
              <p className="text-xs text-ink-muted">{card.hint}</p>
            </div>
          ))}
        </section>
      )}

      {settingsLoading ? (
        <p role="status" className="text-sm text-ink-muted">
          Carregando chave Pix...
        </p>
      ) : (
        <PayoutSettingsForm initial={settings ?? null} />
      )}

      <section className={`${cardClass} flex flex-col gap-4`}>
        <h2 className="text-xl font-semibold text-ink">
          Histórico de repasses
        </h2>

        {loading && (
          <TableSkeleton label="Carregando repasses..." columns={4} />
        )}

        {data &&
          (data.items.length === 0 ? (
            <p className="text-[13px] text-ink-muted">
              Nenhum repasse feito ainda.
            </p>
          ) : (
            <table className="animate-fade-up w-full text-left text-sm">
              <thead className="text-xs text-ink-muted">
                <tr className="border-b border-line">
                  <th className="pb-3 font-normal">Data</th>
                  <th className="pb-3 font-normal">Vendas</th>
                  <th className="pb-3 font-normal">Chave Pix</th>
                  <th className="pb-3 text-right font-normal">Valor</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((payout) => (
                  <tr
                    key={payout.id}
                    className="border-b border-line last:border-0"
                  >
                    <td className="py-3 text-ink">
                      {formatDate(payout.paidAt)}
                    </td>
                    <td className="py-3 text-ink-muted">{payout.itemCount}</td>
                    <td className="py-3 text-ink-muted">
                      {PIX_LABELS[payout.pixKeyType]}: {payout.pixKey}
                    </td>
                    <td className="py-3 text-right font-semibold text-ink">
                      {formatPrice(payout.amountCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}

        {data && data.pagination.totalPages > 1 && (
          <Pagination
            page={page}
            totalPages={data.pagination.totalPages}
            onChange={goToPage}
          />
        )}
      </section>
    </>
  );
};

export default SellerPayoutsPage;
