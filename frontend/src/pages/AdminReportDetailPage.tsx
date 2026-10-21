import { Info } from "lucide-react";
import { useState } from "react";
import { useParams } from "react-router";
import ReportDecision from "../components/admin/ReportDecision";
import ReportedContent from "../components/admin/ReportedContent";
import Badge from "../components/ui/Badge";
import Notice from "../components/ui/Notice";
import useResource from "../hooks/useResource";
import { formatDateTime, formatReportProtocol } from "../lib/format";
import {
  REPORT_TARGET_LABELS,
  reportPriority,
  reportStatusInfo,
} from "../lib/reportStatus";
import { getReport } from "../services/adminService";
import { REPORT_REASON_LABELS } from "../types/social";

const cardClass = "rounded-xl border border-line bg-card p-6";

const loadReport = (id: string, signal: AbortSignal) => getReport(id, signal);

const AdminReportDetailPage = () => {
  const { id = "" } = useParams();
  const {
    data: report,
    loading,
    error,
    refresh,
  } = useResource(loadReport, id, "Não foi possível carregar a denúncia.");

  const [notice, setNotice] = useState<string | null>(null);

  if (loading && !report) {
    return (
      <p role="status" className="text-sm text-ink-muted">
        Carregando denúncia...
      </p>
    );
  }
  if (error || !report) {
    return (
      <p
        role="alert"
        className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
      >
        {error ?? "Denúncia não encontrada."}
      </p>
    );
  }

  const status = reportStatusInfo[report.status];
  const priority = reportPriority(report.reason);

  const handleDecided = (message: string) => {
    setNotice(message);
    refresh();
  };

  return (
    <>
      <div className="flex flex-col gap-3">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Analisar {formatReportProtocol(report.id, report.createdAt)}
        </h1>
        <p className="text-[15px] text-ink-muted">
          {REPORT_TARGET_LABELS[report.targetType]} reportado •{" "}
          {REPORT_REASON_LABELS[report.reason]} • Prioridade{" "}
          {priority.label.toLowerCase()}
        </p>
        <div className="flex gap-2">
          <Badge tone={status.tone}>{status.label}</Badge>
          <Badge tone={priority.tone}>
            Prioridade {priority.label.toLowerCase()}
          </Badge>
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-success-soft px-4 py-3 text-[13px] font-semibold text-success"
        >
          {notice}
        </p>
      )}

      <div className="grid grid-cols-[1fr_380px] items-start gap-6">
        <div className="flex flex-col gap-6">
          <ReportedContent target={report.target} />

          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">Relato</h2>
            <dl className="flex flex-col gap-3 text-[13px]">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Motivo</dt>
                <dd className="text-right text-ink">
                  {REPORT_REASON_LABELS[report.reason]}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Denunciado por</dt>
                <dd className="text-right text-ink">
                  {report.reporter?.name ?? "—"}
                </dd>
              </div>
            </dl>
            <p className="text-[13px] whitespace-pre-line text-ink-muted">
              {report.details ?? "O denunciante não escreveu detalhes."}
            </p>
            <p className="text-xs text-ink-muted">
              Dados do denunciante restritos à equipe. Não são enviados ao
              autor.
            </p>
          </section>

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">Histórico</h2>
            <ul className="flex flex-col gap-2 text-[13px] text-ink-muted">
              <li>{formatDateTime(report.createdAt)} — Denúncia recebida.</li>
              {report.reviewedAt && (
                <li>
                  {formatDateTime(report.reviewedAt)} — {status.label} por{" "}
                  {report.reviewedBy?.name ?? "equipe"}.
                </li>
              )}
            </ul>
          </section>

          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="Decisões claramente separadas"
          >
            “Não procedente” mantém o conteúdo. Remover atua só no comentário;
            suspender tira o modelo do catálogo até a equipe restaurá-lo.
          </Notice>
        </div>

        <aside className="flex flex-col gap-6">
          {report.status === "pending" ? (
            <ReportDecision
              key={report.id}
              report={report}
              onDecided={handleDecided}
            />
          ) : (
            <section className={`${cardClass} flex flex-col gap-3`}>
              <h2 className="text-xl font-semibold text-ink">
                Decisão registrada
              </h2>
              <div>
                <Badge tone={status.tone}>{status.label}</Badge>
              </div>
              <p className="text-[13px] text-ink-muted">
                Por {report.reviewedBy?.name ?? "equipe"}
                {report.reviewedAt &&
                  ` em ${formatDateTime(report.reviewedAt)}`}
                .
              </p>
              <p className="text-sm font-semibold text-ink">Justificativa</p>
              <p className="text-[13px] whitespace-pre-line text-ink-muted">
                {report.resolutionNote ?? "Sem justificativa registrada."}
              </p>
            </section>
          )}
        </aside>
      </div>
    </>
  );
};

export default AdminReportDetailPage;
