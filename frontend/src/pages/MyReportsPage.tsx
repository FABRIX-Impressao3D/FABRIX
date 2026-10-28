import { Info } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import SearchField from "../components/ui/SearchField";
import useResource from "../hooks/useResource";
import {
  formatDate,
  formatDateTime,
  formatReportProtocol,
} from "../lib/format";
import {
  myReportContent,
  myReportOutcome,
  myReportStatusInfo,
} from "../lib/reportStatus";
import { getMyReport, listMyReports } from "../services/socialService";
import { REPORT_REASON_LABELS, type MyReport } from "../types/social";
import TableSkeleton from "../components/ui/TableSkeleton";

const PAGE_SIZE = 10;

const cardClass = "rounded-xl border border-line bg-card p-6";
const selectClass =
  "h-11 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

const STATUS_FILTERS: { value: MyReport["status"]; label: string }[] = [
  { value: "pending", label: "Em análise" },
  { value: "reviewed", label: "Resolvidas" },
  { value: "dismissed", label: "Não procedentes" },
];

const loadPage = (
  arg: { status?: MyReport["status"]; page: number },
  signal: AbortSignal,
) => listMyReports({ ...arg, limit: PAGE_SIZE }, signal);

// null = nenhuma selecionada.
const loadSelected = (id: string | null, signal: AbortSignal) =>
  id ? getMyReport(id, signal) : Promise.resolve(null);

const MyReportsPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const status = STATUS_FILTERS.find(
    (filter) => filter.value === searchParams.get("estado"),
  )?.value;
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);
  const selectedId = searchParams.get("denuncia");

  const { data, loading, error } = useResource(
    loadPage,
    { status, page },
    "Não foi possível carregar suas denúncias.",
  );
  const selected = useResource(
    loadSelected,
    selectedId,
    "Denúncia não encontrada.",
  );

  const [search, setSearch] = useState("");

  const updateParams = (changes: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) =>
      value ? next.set(key, value) : next.delete(key),
    );
    setSearchParams(next);
  };

  // Busca pelo protocolo dentro da página carregada.
  const term = search.trim().toUpperCase();
  const visible = (data?.items ?? []).filter(
    (report) =>
      !term || formatReportProtocol(report.id, report.createdAt).includes(term),
  );

  const detail = selected.data;

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Minhas denúncias
        </h1>
        <p className="text-[15px] text-ink-muted">
          Acompanhe seus protocolos e entenda o resultado de cada análise.
        </p>
      </div>

      <div className="flex items-end gap-4">
        <SearchField
          className="flex-1"
          aria-label="Buscar protocolo"
          placeholder="Buscar protocolo (DEN-...)"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Estado
          <select
            value={status ?? ""}
            onChange={(event) =>
              updateParams({ estado: event.target.value, pagina: "" })
            }
            className={selectClass}
          >
            <option value="">Todos os estados</option>
            {STATUS_FILTERS.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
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
        ) : visible.length === 0 ? (
          <p className="p-6 text-[15px] text-ink-muted">
            {data.items.length === 0
              ? "Você ainda não fez nenhuma denúncia."
              : "Nenhum protocolo encontrado com essa busca."}
          </p>
        ) : (
          <table
            className={`animate-fade-up w-full text-left text-sm ${loading ? "opacity-60" : ""}`}
          >
            <thead className="bg-page text-xs text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Protocolo</th>
                <th className="px-4 py-3 font-semibold">Conteúdo</th>
                <th className="px-4 py-3 font-semibold">Enviado em</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 font-semibold">Detalhes</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((report) => {
                const info = myReportStatusInfo(report);
                return (
                  <tr key={report.id} className="border-t border-line">
                    <td className="px-4 py-4 font-semibold text-ink">
                      {formatReportProtocol(report.id, report.createdAt)}
                    </td>
                    <td className="px-4 py-4 text-ink">
                      {myReportContent(report)}
                    </td>
                    <td className="px-4 py-4 text-ink-muted">
                      {formatDate(report.createdAt)}
                    </td>
                    <td className="px-4 py-4">
                      <Badge tone={info.tone}>{info.label}</Badge>
                    </td>
                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => updateParams({ denuncia: report.id })}
                        className="font-semibold text-action"
                      >
                        {report.status === "pending"
                          ? "Acompanhar"
                          : "Ver resultado"}
                      </button>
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
              onChange={(next) => updateParams({ pagina: String(next) })}
            />
          </div>
        )}
      </section>

      {selected.error && (
        <p role="alert" className="text-sm font-semibold text-warning">
          {selected.error}
        </p>
      )}

      {detail && (
        <section className={`${cardClass} flex flex-col gap-4`}>
          <h2 className="text-xl font-semibold text-ink">
            {formatReportProtocol(detail.id, detail.createdAt)} • Resultado da
            análise
          </h2>
          <div>
            <Badge tone={myReportStatusInfo(detail).tone}>
              {myReportStatusInfo(detail).label}
            </Badge>
          </div>
          <dl className="flex flex-col gap-3 text-[13px]">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Conteúdo</dt>
              <dd className="text-right text-ink">{myReportContent(detail)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Motivo informado</dt>
              <dd className="text-right text-ink">
                {REPORT_REASON_LABELS[detail.reason]}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Enviado em</dt>
              <dd className="text-right text-ink">
                {formatDateTime(detail.createdAt)}
              </dd>
            </div>
            {detail.reviewedAt && (
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Decisão em</dt>
                <dd className="text-right text-ink">
                  {formatDateTime(detail.reviewedAt)}
                </dd>
              </div>
            )}
          </dl>
          <p className="text-[15px] text-ink">{myReportOutcome(detail)}</p>
          {detail.details && (
            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold text-ink">Seu relato</p>
              <p className="text-[13px] whitespace-pre-line text-ink-muted">
                “{detail.details}”
              </p>
            </div>
          )}
          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={() => navigate("/notificacoes?aba=reports")}
            >
              Ver notificações
            </Button>
            {detail.target?.conversationId && (
              <Button
                variant="secondary"
                onClick={() =>
                  navigate(`/mensagens/${detail.target?.conversationId}`)
                }
              >
                Abrir conversa
              </Button>
            )}
          </div>
        </section>
      )}

      <section className={`${cardClass} flex flex-col gap-2`}>
        <h2 className="text-xl font-semibold text-ink">
          Como os estados funcionam
        </h2>
        <p className="text-[13px] text-ink-muted">
          Em análise: estamos verificando o relato. Resolvida: confirmamos a
          violação e aplicamos uma medida. Não procedente: não encontramos
          violação das diretrizes.
        </p>
      </section>

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="Privacidade do denunciante"
      >
        Seu nome nunca aparece para o autor do conteúdo. Este acompanhamento é
        visível só para você e para a equipe de moderação.
      </Notice>
    </>
  );
};

export default MyReportsPage;
