import { Banknote, Clock, History, Info, KeyRound } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import StatCard from "../components/admin/StatCard";
import Button from "../components/ui/Button";
import Pagination from "../components/ui/Pagination";
import useResource from "../hooks/useResource";
import { downloadCsv } from "../lib/csv";
import { formatDateTime, formatPrice } from "../lib/format";
import {
  hasBalance,
  pixReminderLink,
  sellerLabel,
  toPayoutCsv,
} from "../lib/payouts";
import { PIX_LABELS } from "../lib/pixKeyType";
import { getPayoutSummary, listAdminPayouts } from "../services/adminService";
import type { PayoutSummaryRow } from "../types/admin";

const PAGE_SIZE = 10;

const cardClass = "rounded-xl border border-line bg-card";

type Tab = "repassar" | "historico" | "sem-pix";

const loadSummary = (_: null, signal: AbortSignal) => getPayoutSummary(signal);

const loadHistory = (
  arg: { sellerId: string | undefined; page: number },
  signal: AbortSignal,
) => listAdminPayouts(arg.sellerId, arg.page, PAGE_SIZE, signal);

const parseTab = (value: string | null): Tab =>
  value === "historico" || value === "sem-pix" ? value : "repassar";

const PixCell = ({ row }: { row: PayoutSummaryRow }) =>
  row.pixKey && row.pixKeyType ? (
    <>
      <p className="text-xs text-ink-muted">{PIX_LABELS[row.pixKeyType]}</p>
      <p className="break-all text-ink">{row.pixKey}</p>
    </>
  ) : (
    <>
      <p className="text-xs text-ink-muted">Sem chave</p>
      <p className="font-semibold text-warning">Não cadastrada</p>
    </>
  );

const AdminPayoutsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = parseTab(searchParams.get("aba"));
  const sellerId = searchParams.get("vendedor") ?? undefined;
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);

  const summary = useResource(
    loadSummary,
    null,
    "Não foi possível carregar os saldos.",
  );
  const history = useResource(
    loadHistory,
    { sellerId, page },
    "Não foi possível carregar o histórico.",
  );

  const rows = summary.data ?? [];
  const withBalance = rows.filter(hasBalance);
  const toPay = withBalance.filter((row) => row.pixKey);
  const missingPix = withBalance.filter((row) => !row.pixKey);
  const totalAvailable = withBalance.reduce(
    (sum, row) => sum + row.availableCents,
    0,
  );
  const totalPending = rows.reduce((sum, row) => sum + row.pendingCents, 0);

  const tabs: { value: Tab; label: string; count?: number }[] = [
    {
      value: "repassar",
      label: "A repassar",
      count: summary.data && toPay.length,
    },
    {
      value: "historico",
      label: "Histórico",
      count: history.data?.pagination.totalItems,
    },
    {
      value: "sem-pix",
      label: "Sem chave Pix",
      count: summary.data && missingPix.length,
    },
  ];

  const changeTab = (value: Tab) =>
    setSearchParams(value === "repassar" ? {} : { aba: value });

  const showHistoryOf = (id: string) =>
    setSearchParams({ aba: "historico", vendedor: id });

  const changePage = (next: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("pagina", String(next));
    setSearchParams(params);
  };

  const balanceRows = tab === "sem-pix" ? missingPix : toPay;

  return (
    <>
      <div className="flex items-start justify-between gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
            Repasses aos vendedores
          </h1>
          <p className="text-[15px] text-ink-muted">
            Saldo liberado após a carência de cada venda. Registre cada Pix
            enviado para manter o histórico.
          </p>
        </div>
        <Button
          variant="secondary"
          disabled={withBalance.length === 0}
          onClick={() =>
            downloadCsv(toPayoutCsv(withBalance), "fabrix-repasses.csv")
          }
        >
          Exportar CSV
        </Button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard
          label="Disponível para repasse"
          value={summary.data ? formatPrice(totalAvailable) : "—"}
          hint={`${withBalance.length} ${withBalance.length === 1 ? "vendedor" : "vendedores"} com saldo liberado`}
          icon={Banknote}
        />
        <StatCard
          label="Em carência"
          value={summary.data ? formatPrice(totalPending) : "—"}
          hint="libera ao fim da carência de cada venda"
          icon={Clock}
        />
        <StatCard
          label="Repasses registrados"
          value={history.data?.pagination.totalItems ?? "—"}
          hint={sellerId ? "deste vendedor" : "desde o início"}
          icon={History}
        />
        <StatCard
          label="Sem chave Pix"
          value={summary.data ? missingPix.length : "—"}
          hint={
            missingPix.length === 1
              ? "vendedor precisa cadastrar"
              : "vendedores precisam cadastrar"
          }
          icon={KeyRound}
        />
      </div>

      {missingPix.length > 0 && (
        <div className="flex items-start gap-3 rounded-lg bg-warning-soft p-4 text-warning">
          <Info size={20} className="mt-0.5 shrink-0" aria-hidden />
          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold">
              {missingPix.length === 1
                ? `${sellerLabel(missingPix[0])} tem saldo, mas não cadastrou chave Pix`
                : `${missingPix.length} vendedores têm saldo, mas não cadastraram chave Pix`}
            </p>
            <p className="text-[13px]">
              O repasse fica bloqueado até a chave ser cadastrada em
              Recebimentos. Envie um lembrete ao vendedor.
            </p>
          </div>
        </div>
      )}

      <div
        role="group"
        aria-label="Repasses"
        className="flex gap-x-6 border-b border-line"
      >
        {tabs.map((item) => {
          const active = tab === item.value;
          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={active}
              onClick={() => changeTab(item.value)}
              className={`-mb-px border-b-2 pb-3 text-[15px] ${
                active
                  ? "border-action font-semibold text-action"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              {item.label}
              {item.count !== undefined && ` (${item.count})`}
            </button>
          );
        })}
      </div>

      {tab !== "historico" ? (
        <section className={cardClass} aria-busy={summary.loading}>
          {summary.error ? (
            <p role="alert" className="p-6 text-sm font-semibold text-warning">
              {summary.error}
            </p>
          ) : !summary.data ? (
            <p role="status" className="p-6 text-sm text-ink-muted">
              Carregando saldos...
            </p>
          ) : balanceRows.length === 0 ? (
            <p className="p-6 text-[15px] text-ink-muted">
              {tab === "sem-pix"
                ? "Todos os vendedores com saldo têm chave Pix."
                : "Nenhum vendedor com saldo liberado agora."}
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-page text-xs text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Vendedor</th>
                  <th className="px-4 py-3 font-semibold">Chave Pix</th>
                  <th className="px-4 py-3 font-semibold">Disponível</th>
                  <th className="px-4 py-3 font-semibold">Em carência</th>
                  <th className="px-4 py-3 text-right font-semibold">Ação</th>
                </tr>
              </thead>
              <tbody>
                {balanceRows.map((row) => (
                  <tr key={row.sellerId} className="border-t border-line">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-ink">
                        {sellerLabel(row)}
                      </p>
                      <p className="text-xs text-ink-muted">{row.email}</p>
                    </td>
                    <td className="px-4 py-4">
                      <PixCell row={row} />
                    </td>
                    <td className="px-4 py-4 font-semibold text-ink">
                      {formatPrice(row.availableCents)}
                    </td>
                    <td className="px-4 py-4 text-ink-muted">
                      {formatPrice(row.pendingCents)}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex flex-col items-end gap-1">
                        {row.pixKey ? (
                          <Link
                            to={`/admin/repasses/${row.sellerId}`}
                            className="font-semibold whitespace-nowrap text-action"
                          >
                            Registrar repasse →
                          </Link>
                        ) : (
                          <a
                            href={pixReminderLink(row)}
                            className="font-semibold whitespace-nowrap text-action"
                          >
                            Lembrar vendedor →
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => showHistoryOf(row.sellerId)}
                          className="text-xs text-ink-muted hover:text-ink"
                        >
                          Ver histórico
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {summary.data && balanceRows.length > 0 && (
            <p className="border-t border-line px-4 py-3 text-xs text-ink-muted">
              Mostrando {balanceRows.length} de {withBalance.length}{" "}
              {withBalance.length === 1 ? "vendedor" : "vendedores"} com saldo
            </p>
          )}
        </section>
      ) : (
        <section className={cardClass} aria-busy={history.loading}>
          {sellerId && (
            <div className="flex items-center justify-between border-b border-line px-6 py-3 text-[13px]">
              <span className="text-ink-muted">
                Só {history.data?.items[0]?.seller?.name ?? "este vendedor"}
              </span>
              <button
                type="button"
                onClick={() => setSearchParams({ aba: "historico" })}
                className="font-semibold text-action"
              >
                Limpar filtro
              </button>
            </div>
          )}

          {history.error ? (
            <p role="alert" className="p-6 text-sm font-semibold text-warning">
              {history.error}
            </p>
          ) : !history.data ? (
            <p role="status" className="p-6 text-sm text-ink-muted">
              Carregando histórico...
            </p>
          ) : history.data.items.length === 0 ? (
            <p className="p-6 text-[15px] text-ink-muted">
              Nenhum repasse registrado ainda.
            </p>
          ) : (
            <table
              className={`w-full text-left text-sm ${history.loading ? "opacity-60" : ""}`}
            >
              <thead className="bg-page text-xs text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Pago em</th>
                  <th className="px-4 py-3 font-semibold">Vendedor</th>
                  <th className="px-4 py-3 font-semibold">Valor</th>
                  <th className="px-4 py-3 font-semibold">Vendas</th>
                  <th className="px-4 py-3 font-semibold">Chave Pix</th>
                  <th className="px-4 py-3 font-semibold">Observação</th>
                </tr>
              </thead>
              <tbody>
                {history.data.items.map((payout) => (
                  <tr key={payout.id} className="border-t border-line">
                    <td className="px-4 py-4 text-ink-muted">
                      {formatDateTime(payout.paidAt)}
                    </td>
                    <td className="px-4 py-4 text-ink">
                      {payout.seller?.name ?? "—"}
                    </td>
                    <td className="px-4 py-4 font-semibold text-ink">
                      {formatPrice(payout.amountCents)}
                    </td>
                    <td className="px-4 py-4 text-ink">{payout.itemCount}</td>
                    <td className="px-4 py-4 text-ink-muted">
                      {PIX_LABELS[payout.pixKeyType]}: {payout.pixKey}
                    </td>
                    <td className="px-4 py-4 text-ink-muted">
                      {payout.note ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {history.data && history.data.pagination.totalPages > 1 && (
            <div className="flex justify-end border-t border-line px-4 py-3">
              <Pagination
                page={page}
                totalPages={history.data.pagination.totalPages}
                onChange={changePage}
              />
            </div>
          )}
        </section>
      )}

      <section className={`${cardClass} flex flex-col gap-3 p-6`}>
        <h2 className="text-xl font-semibold text-ink">
          Como funciona o repasse
        </h2>
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-[15px] text-ink-muted">
          <li>Cada item vendido entra em carência até a data de liberação.</li>
          <li>Depois disso, o valor fica disponível e aparece nesta lista.</li>
          <li>
            A equipe envia o Pix fora da plataforma e registra o repasse aqui: o
            saldo do vendedor é zerado e ele recebe uma notificação.
          </li>
        </ol>
      </section>
    </>
  );
};

export default AdminPayoutsPage;
