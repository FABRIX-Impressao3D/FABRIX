import { Info } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { Link, useSearchParams } from "react-router";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import SearchField from "../components/ui/SearchField";
import useResource from "../hooks/useResource";
import { formatDate, formatReportProtocol } from "../lib/format";
import {
  REPORT_TARGET_LABELS,
  reportPriority,
  reportStatusInfo,
} from "../lib/reportStatus";
import { listReports } from "../services/adminService";
import type { ContentReport, ReportStatus } from "../types/admin";
import { REPORT_REASON_LABELS } from "../types/social";
import TableSkeleton from "../components/ui/TableSkeleton";

const PAGE_SIZE = 10;

type Tab = ReportStatus | "all";

const TABS: { value: Tab; label: string }[] = [
  { value: "pending", label: "Pendentes" },
  { value: "reviewed", label: "Procedentes" },
  { value: "dismissed", label: "Não procedentes" },
  { value: "all", label: "Todas" },
];

const toStatus = (tab: Tab) => (tab === "all" ? undefined : tab);

type TargetType = ContentReport["targetType"];

const TARGET_TYPES = Object.keys(REPORT_TARGET_LABELS) as TargetType[];

const selectClass =
  "h-11 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

const loadPage = (
  arg: { tab: Tab; page: number; targetType?: TargetType; q: string },
  signal: AbortSignal,
) =>
  listReports(
    {
      status: toStatus(arg.tab),
      targetType: arg.targetType,
      q: arg.q,
      page: arg.page,
      limit: PAGE_SIZE,
    },
    signal,
  );

const parseTab = (value: string | null): Tab =>
  TABS.find((tab) => tab.value === value)?.value ?? "pending";

const parseTargetType = (value: string | null) =>
  TARGET_TYPES.find((type) => type === value);

const AdminReportsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = parseTab(searchParams.get("status"));
  const targetType = parseTargetType(searchParams.get("tipo"));
  const q = searchParams.get("q") ?? "";
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);

  const [term, setTerm] = useState(q);

  const { data, loading, error } = useResource(
    loadPage,
    { tab, page, targetType, q },
    "Não foi possível carregar as denúncias.",
  );

  const counts = data?.counts && {
    ...data.counts,
    all: data.counts.pending + data.counts.reviewed + data.counts.dismissed,
  };

  // Mudar aba, tipo ou busca volta para a primeira página.
  const updateFilters = (changes: {
    status?: string;
    tipo?: string;
    q?: string;
  }) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) =>
      value ? next.set(key, value) : next.delete(key),
    );
    next.delete("pagina");
    setSearchParams(next);
  };

  const handleSearch = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateFilters({ q: term.trim() });
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Fila de denúncias
        </h1>
        <p className="text-[15px] text-ink-muted">
          Analise conteúdo reportado com contexto, privacidade e decisões
          fundamentadas.
        </p>
      </div>

      <div
        role="group"
        aria-label="Filtrar por situação"
        className="flex flex-wrap gap-x-6 border-b border-line"
      >
        {TABS.map(({ value, label }) => {
          const active = value === tab;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => updateFilters({ status: value })}
              className={`-mb-px border-b-2 pb-3 text-[15px] ${
                active
                  ? "border-action font-semibold text-action"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              {label}
              {counts && ` (${counts[value]})`}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <form onSubmit={handleSearch} className="flex min-w-80 flex-1 gap-3">
          <SearchField
            className="flex-1"
            aria-label="Buscar denúncias"
            placeholder="Protocolo (ex.: DEN-2026-AB12)"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
          <Button type="submit" variant="secondary">
            Buscar
          </Button>
        </form>

        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Tipo de conteúdo
          <select
            value={targetType ?? ""}
            onChange={(event) => updateFilters({ tipo: event.target.value })}
            className={selectClass}
          >
            <option value="">Todos os tipos</option>
            {TARGET_TYPES.map((type) => (
              <option key={type} value={type}>
                {REPORT_TARGET_LABELS[type]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      <section
        className="rounded-xl border border-line bg-card"
        aria-busy={loading}
      >
        {!data ? (
          <TableSkeleton label="Carregando denúncias..." columns={5} />
        ) : data.items.length === 0 ? (
          <p className="p-6 text-[15px] text-ink-muted">
            {q || targetType
              ? "Nenhuma denúncia encontrada com esses filtros."
              : "Nenhuma denúncia nesta situação."}
          </p>
        ) : (
          <table
            className={`animate-fade-up w-full text-left text-sm ${loading ? "opacity-60" : ""}`}
          >
            <thead className="bg-page text-xs text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Protocolo</th>
                <th className="px-4 py-3 font-semibold">Tipo / motivo</th>
                <th className="px-4 py-3 font-semibold">Situação</th>
                <th className="px-4 py-3 font-semibold">Prioridade</th>
                <th className="px-4 py-3 font-semibold">Ação</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((report) => {
                const status = reportStatusInfo[report.status];
                const priority = reportPriority(report.reason);
                return (
                  <tr key={report.id} className="border-t border-line">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-ink">
                        {formatReportProtocol(report.id, report.createdAt)}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {formatDate(report.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-ink">
                        {REPORT_TARGET_LABELS[report.targetType]}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {REPORT_REASON_LABELS[report.reason]}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <Badge tone={status.tone}>{status.label}</Badge>
                    </td>
                    <td className="px-4 py-4">
                      <Badge tone={priority.tone}>{priority.label}</Badge>
                    </td>
                    <td className="px-4 py-4">
                      <Link
                        to={`/admin/denuncias/${report.id}`}
                        className="font-semibold text-action"
                      >
                        {report.status === "pending"
                          ? "Abrir análise"
                          : "Ver decisão"}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {data && data.pagination.totalPages > 1 && (
          <div className="flex justify-end border-t border-line px-4 py-3">
            <Pagination
              page={page}
              totalPages={data.pagination.totalPages}
              onChange={(next) => {
                const params = new URLSearchParams(searchParams);
                params.set("pagina", String(next));
                setSearchParams(params);
              }}
            />
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-line bg-card p-6">
        <h2 className="text-xl font-semibold text-ink">
          Critérios de prioridade
        </h2>
        <p className="text-[15px] text-ink-muted">
          Alta: conteúdo ofensivo, discurso de ódio ou conteúdo sexual. Normal:
          spam ou propriedade intelectual. Baixa: outros motivos. A prioridade
          orienta a fila, mas não determina a decisão.
        </p>
      </section>

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="Proteja a identidade de quem denuncia"
      >
        Não copie dados do denunciante para mensagens ao autor. A justificativa
        fica registrada só para a equipe.
      </Notice>
    </>
  );
};

export default AdminReportsPage;
