import { Banknote, Info } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import StatCard from "../components/admin/StatCard";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import useResource from "../hooks/useResource";
import { getErrorMessage } from "../lib/api";
import { formatDate, formatDateTime, formatPrice } from "../lib/format";
import { PIX_LABELS } from "../lib/pixKeyType";
import {
  downloadPayoutsCsv,
  getPayoutSummary,
  listAdminPayouts,
} from "../services/adminService";

const PAGE_SIZE = 10;

type Tab = "pending" | "history" | "nopix";

const cardClass = "rounded-xl border border-line bg-card";

const loadSummary = (_: null, signal: AbortSignal) => getPayoutSummary(signal);

const loadHistory = (
  arg: { sellerId: string | undefined; page: number },
  signal: AbortSignal,
) => listAdminPayouts(arg.sellerId, arg.page, PAGE_SIZE, signal);

const parseTab = (value: string | null): Tab =>
  value === "historico" ? "history" : value === "sem-chave" ? "nopix" : "pending";

const TAB_PARAM: Record<Tab, string> = {
  pending: "a-repassar",
  history: "historico",
  nopix: "sem-chave",
};

const AdminPayoutsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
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
    { sellerId, page: tab === "history" ? page : 1 },
    "Não foi possível carregar o histórico.",
  );

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const notice = (location.state as { notice?: string } | null)?.notice;
  const rows = summary.data?.rows ?? [];
  const stats = summary.data?.stats;
  const withoutPix = rows.filter((row) => !row.pixKey);
  const tabRows = tab === "nopix" ? withoutPix : rows;
  const pageRows = tabRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const rowPages = Math.max(1, Math.ceil(tabRows.length / PAGE_SIZE));

  const changeTab = (next: Tab) => {
    setSearchParams({ aba: TAB_PARAM[next] });
  };

  const changePage = (next: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("pagina", String(next));
    setSearchParams(params);
  };

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);

    try {
      await downloadPayoutsCsv(sellerId);
    } catch (err) {
      setExportError(getErrorMessage(err, "Não foi possível exportar o CSV."));
    } finally {
      setExporting(false);
    }
  };

  const month = new Date().toLocaleDateString("pt-BR", { month: "long" });

  const tabs: { value: Tab; label: string; count: number | undefined }[] = [
    { value: "pending", label: "A repassar", count: stats?.sellersWithBalance },
    {
      value: "history",
      label: "Histórico",
      count: history.data?.pagination.totalItems,
    },
    { value: "nopix", label: "Sem chave Pix", count: stats?.sellersWithoutPix },
  ];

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
        <Button variant="secondary" disabled={exporting} onClick={handleExport}>
          {exporting ? "Exportando..." : "Exportar CSV"}
        </Button>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-success-soft px-4 py-3 text-[13px] font-semibold text-success"
        >
          {notice}
        </p>
      )}
      {exportError && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {exportError}
        </p>
      )}

      {stats && (
        <section aria-label="Resumo" className="grid grid-cols-4 gap-4">
          <StatCard
            label="Disponível para repasse"
            value={formatPrice(stats.availableCents)}
            icon={Banknote}
            hint={`${stats.sellersWithBalance} ${stats.sellersWithBalance === 1 ? "vendedor com saldo liberado" : "vendedores com saldo liberado"}`}
          />
          <StatCard
            label="Em carência"
            value={formatPrice(stats.pendingCents)}
            icon={Banknote}
            hint={
              stats.nextReleaseAt
                ? `próxima liberação em ${formatDate(stats.nextReleaseAt)}`
                : "nada em carência"
            }
          />
          <StatCard
            label={`Repassado em ${month}`}
            value={formatPrice(stats.paidThisMonthCents)}
            icon={Banknote}
            hint={`${stats.paidThisMonthCount} ${stats.paidThisMonthCount === 1 ? "repasse registrado" : "repasses registrados"}`}
          />
          <StatCard
            label="Sem chave Pix"
            value={stats.sellersWithoutPix}
            icon={Banknote}
            hint={
              stats.sellersWithoutPix === 1
                ? "vendedor precisa cadastrar"
                : "vendedores precisam cadastrar"
            }
          />
        </section>
      )}

      {withoutPix.length > 0 && (
        <p
          role="note"
          className="flex flex-col gap-1 rounded-lg bg-warning-soft px-4 py-3 text-[13px] text-warning"
        >
          <span className="font-semibold">
            {withoutPix.map((row) => row.name).join(", ")}{" "}
            {withoutPix.length === 1 ? "tem saldo, mas não cadastrou" : "têm saldo, mas não cadastraram"}{" "}
            chave Pix
          </span>
          <span>
            O repasse fica bloqueado até a chave ser cadastrada em
            Recebimentos.
          </span>
        </p>
      )}

      <div
        role="group"
        aria-label="Filtrar repasses"
        className="flex flex-wrap gap-x-6 border-b border-line"
      >
        {tabs.map(({ value, label, count }) => {
          const active = value === tab;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => changeTab(value)}
              className={`-mb-px border-b-2 pb-3 text-[15px] ${
                active
                  ? "border-action font-semibold text-action"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              {label}
              {count !== undefined && ` (${count})`}
            </button>
          );
        })}
      </div>

      {tab !== "history" ? (
        <section className={cardClass} aria-busy={summary.loading}>
          {summary.error ? (
            <p role="alert" className="p-6 text-sm font-semibold text-warning">
              {summary.error}
            </p>
          ) : !summary.data ? (
            <p role="status" className="p-6 text-sm text-ink-muted">
              Carregando saldos...
            </p>
          ) : tabRows.length === 0 ? (
            <p className="p-6 text-[15px] text-ink-muted">
              {tab === "nopix"
                ? "Nenhum vendedor com saldo está sem chave Pix."
                : "Nenhum vendedor com saldo disponível agora."}
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-page text-xs text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Vendedor</th>
                  <th className="px-4 py-3 font-semibold">Chave Pix</th>
                  <th className="px-4 py-3 font-semibold">Disponível</th>
                  <th className="px-4 py-3 font-semibold">Em carência</th>
                  <th className="px-4 py-3 font-semibold">Ação</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row) => (
                  <tr key={row.sellerId} className="border-t border-line">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-ink">{row.name}</p>
                      <p className="text-xs text-ink-muted">{row.email}</p>
                    </td>
                    <td className="px-4 py-4">
                      {row.pixKey && row.pixKeyType ? (
                        <>
                          <p className="text-xs text-ink-muted">
                            {PIX_LABELS[row.pixKeyType]}
                          </p>
                          <p className="text-ink">{row.pixKey}</p>
                        </>
                      ) : (
                        <>
                          <p className="text-xs text-ink-muted">Sem chave</p>
                          <Badge tone="warning">Não cadastrada</Badge>
                        </>
                      )}
                    </td>
                    <td className="px-4 py-4 font-semibold text-ink">
                      {formatPrice(row.availableCents)}
                    </td>
                    <td className="px-4 py-4 text-ink-muted">
                      {formatPrice(row.pendingCents)}
                    </td>
                    <td className="px-4 py-4">
                      {row.pixKey ? (
                        <div className="flex flex-col items-start gap-1">
                          <Link
                            to={`/admin/repasses/${row.sellerId}`}
                            className="font-semibold text-action"
                          >
                            Registrar repasse →
                          </Link>
                          <Link
                            to={`/admin/repasses?aba=historico&vendedor=${row.sellerId}`}
                            className="text-xs text-ink-muted hover:text-ink"
                          >
                            Ver histórico
                          </Link>
                        </div>
                      ) : (
                        <span className="text-xs text-ink-muted">
                          Aguardando a chave Pix
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tabRows.length > 0 && (
            <div className="flex items-center justify-between border-t border-line px-4 py-3">
              <p className="text-xs text-ink-muted">
                Mostrando {pageRows.length} de {tabRows.length}{" "}
                {tabRows.length === 1 ? "vendedor" : "vendedores"}
              </p>
              {rowPages > 1 && (
                <Pagination
                  page={page}
                  totalPages={rowPages}
                  onChange={changePage}
                />
              )}
            </div>
          )}
        </section>
      ) : (
        <section className={cardClass} aria-busy={history.loading}>
          {sellerId && (
            <div className="flex items-center justify-between border-b border-line px-6 py-4 text-[13px]">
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

      <section className="flex flex-col gap-3 rounded-xl border border-line bg-card p-6">
        <h2 className="text-xl font-semibold text-ink">
          Como funciona o repasse
        </h2>
        <ol className="flex flex-col gap-1 text-[15px] text-ink-muted">
          <li>1. Cada item vendido entra em carência até a data de liberação.</li>
          <li>
            2. Depois disso o valor fica disponível e aparece na aba A repassar.
          </li>
          <li>
            3. A equipe envia o Pix fora da plataforma e registra o repasse
            aqui; o saldo do vendedor é zerado e ele recebe uma notificação.
          </li>
        </ol>
      </section>

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="O Pix é feito fora da Fabrix"
      >
        Faça a transferência no banco e só depois registre. O registro baixa
        todo o saldo disponível do vendedor e não pode ser desfeito.
      </Notice>
    </>
  );
};

export default AdminPayoutsPage;
