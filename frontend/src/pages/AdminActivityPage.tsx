import {
  CalendarCheck,
  CalendarRange,
  ClipboardList,
  Info,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import StatCard from "../components/admin/StatCard";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import useResource from "../hooks/useResource";
import { getErrorMessage } from "../lib/api";
import {
  downloadCsv,
  fetchAllActivity,
  toActivityCsv,
} from "../lib/activityCsv";
import {
  activityDetail,
  activityTarget,
  AUDIT_ACTION_LABELS,
} from "../lib/auditActions";
import { formatDateTime } from "../lib/format";
import { listActivity, listAdminUsers } from "../services/adminService";
import TableSkeleton from "../components/ui/TableSkeleton";

const PAGE_SIZE = 20;
const DAY_MS = 24 * 60 * 60 * 1000;

const selectClass =
  "h-11 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

type Period = "today" | "7d" | "30d" | "all";

const PERIODS: { value: Period; label: string }[] = [
  { value: "today", label: "Hoje" },
  { value: "7d", label: "Últimos 7 dias" },
  { value: "30d", label: "Últimos 30 dias" },
  { value: "all", label: "Todo o histórico" },
];

type Filters = { period: Period; actorId?: string; action?: string };

// Chamado só no loader e na exportação, nunca no render.
const periodStart = (period: Period): string | undefined => {
  if (period === "all") return undefined;
  const now = new Date();
  if (period === "today") {
    now.setHours(0, 0, 0, 0);
    return now.toISOString();
  }
  return new Date(
    now.getTime() - (period === "7d" ? 7 : 30) * DAY_MS,
  ).toISOString();
};

const toQuery = ({ period, actorId, action }: Filters) => ({
  from: periodStart(period),
  actorId,
  action,
});

const loadStats = async (_: null, signal: AbortSignal) => {
  const [today, week, total, admins] = await Promise.all([
    listActivity({ page: 1, limit: 1, from: periodStart("today") }, signal),
    listActivity({ page: 1, limit: 1, from: periodStart("7d") }, signal),
    listActivity({ page: 1, limit: 1 }, signal),
    listAdminUsers({ q: "", role: "admin", page: 1, limit: 100 }, signal),
  ]);

  return {
    today: today.pagination.totalItems,
    week: week.pagination.totalItems,
    total: total.pagination.totalItems,
    admins: admins.items,
  };
};

const loadPage = (arg: Filters & { page: number }, signal: AbortSignal) =>
  listActivity({ page: arg.page, limit: PAGE_SIZE, ...toQuery(arg) }, signal);

const parsePeriod = (value: string | null): Period =>
  PERIODS.find((period) => period.value === value)?.value ?? "7d";

const AdminActivityPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters: Filters = {
    period: parsePeriod(searchParams.get("periodo")),
    actorId: searchParams.get("responsavel") ?? undefined,
    action: searchParams.get("acao") ?? undefined,
  };
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);

  const stats = useResource(loadStats, null, "");
  const { data, loading, error } = useResource(
    loadPage,
    { ...filters, page },
    "Não foi possível carregar a atividade.",
  );

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const admins = stats.data?.admins ?? [];

  // Trocar um filtro volta para a primeira página.
  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("pagina");
    setSearchParams(next);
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
      const items = await fetchAllActivity(toQuery(filters));
      downloadCsv(
        toActivityCsv(items),
        `atividade-fabrix-${new Date().toISOString().slice(0, 10)}.csv`,
      );
    } catch (err) {
      setExportError(getErrorMessage(err, "Não foi possível exportar o CSV."));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="flex items-start justify-between gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
            Atividade administrativa
          </h1>
          <p className="text-[15px] text-ink-muted">
            Consulte as ações da equipe, os responsáveis e o alvo de cada
            operação.
          </p>
        </div>
        <Button
          variant="secondary"
          disabled={exporting || !data?.items.length}
          onClick={handleExport}
        >
          {exporting ? "Exportando..." : "Exportar CSV"}
        </Button>
      </div>

      <section aria-label="Resumo" className="grid grid-cols-4 gap-4">
        <StatCard
          label="Ações hoje"
          value={stats.data?.today ?? 0}
          hint="desde 00h00"
          icon={CalendarCheck}
        />
        <StatCard
          label="Últimos 7 dias"
          value={stats.data?.week ?? 0}
          hint="ações registradas"
          icon={CalendarRange}
        />
        <StatCard
          label="Total registrado"
          value={stats.data?.total ?? 0}
          hint="desde o início da auditoria"
          icon={ClipboardList}
        />
        <StatCard
          label="Equipe de administração"
          value={admins.length}
          hint={
            admins
              .slice(0, 3)
              .map((admin) => admin.name.split(" ")[0])
              .join(", ") || "—"
          }
          icon={Users}
        />
      </section>

      {exportError && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {exportError}
        </p>
      )}

      <section className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6">
        <h2 className="text-xl font-semibold text-ink">Filtrar histórico</h2>
        <div className="grid grid-cols-3 gap-4">
          <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
            Período
            <select
              value={filters.period}
              onChange={(event) => updateFilter("periodo", event.target.value)}
              className={selectClass}
            >
              {PERIODS.map((period) => (
                <option key={period.value} value={period.value}>
                  {period.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
            Responsável
            <select
              value={filters.actorId ?? ""}
              onChange={(event) =>
                updateFilter("responsavel", event.target.value)
              }
              className={selectClass}
            >
              <option value="">Todos os responsáveis</option>
              {admins.map((admin) => (
                <option key={admin.id} value={admin.id}>
                  {admin.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
            Tipo de ação
            <select
              value={filters.action ?? ""}
              onChange={(event) => updateFilter("acao", event.target.value)}
              className={selectClass}
            >
              <option value="">Todos os tipos</option>
              {Object.entries(AUDIT_ACTION_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      {data && (
        <div className="flex justify-between text-[13px] text-ink-muted">
          <p>
            {PERIODS.find((period) => period.value === filters.period)?.label} •{" "}
            {data.pagination.totalItems.toLocaleString("pt-BR")} registros
            encontrados
          </p>
          <p>Mais recentes primeiro</p>
        </div>
      )}

      <section
        className="rounded-xl border border-line bg-card"
        aria-busy={loading}
      >
        {!data ? (
          <TableSkeleton label="Carregando atividade..." columns={5} />
        ) : data.items.length === 0 ? (
          <p className="p-6 text-[15px] text-ink-muted">
            Nenhuma ação registrada com esses filtros.
          </p>
        ) : (
          <table
            className={`animate-fade-up w-full text-left text-sm ${loading ? "opacity-60" : ""}`}
          >
            <thead className="bg-page text-xs text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Data e hora</th>
                <th className="px-4 py-3 font-semibold">Responsável</th>
                <th className="px-4 py-3 font-semibold">Ação administrativa</th>
                <th className="px-4 py-3 font-semibold">Alvo</th>
                <th className="px-4 py-3 font-semibold">Resultado / ação</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((entry) => {
                const target = activityTarget(entry);
                const detail = activityDetail(entry);
                return (
                  <tr key={entry.id} className="border-t border-line">
                    <td className="px-4 py-4 text-ink">
                      {formatDateTime(entry.createdAt)}
                    </td>
                    <td className="px-4 py-4 font-semibold text-ink">
                      {entry.actor?.name ?? "—"}
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-ink">{entry.summary}</p>
                      {detail && (
                        <p className="text-xs text-ink-muted">{detail}</p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-ink">{target.title}</p>
                      <p className="text-xs text-ink-muted">{target.label}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-success">Concluído</p>
                      {target.to && (
                        <Link
                          to={target.to}
                          className="text-[13px] font-semibold text-action"
                        >
                          Ver registro →
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {data && data.items.length > 0 && (
          <div className="flex items-center justify-between border-t border-line px-4 py-3">
            <p className="text-xs text-ink-muted">
              Mostrando {data.items.length} de{" "}
              {data.pagination.totalItems.toLocaleString("pt-BR")} registros
            </p>
            {data.pagination.totalPages > 1 && (
              <Pagination
                page={page}
                totalPages={data.pagination.totalPages}
                onChange={changePage}
              />
            )}
          </div>
        )}
      </section>

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="Histórico preservado"
      >
        Cada registro é gravado junto com a decisão: se ele falhar, a ação é
        desfeita. Por isso só aparecem ações concluídas, com o responsável e o
        horário de Brasília.
      </Notice>
    </>
  );
};

export default AdminActivityPage;
