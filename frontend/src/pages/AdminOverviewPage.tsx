import { Info } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import useAdminOverview from "../hooks/useAdminOverview";
import { getErrorMessage } from "../lib/api";
import {
  formatApplicationProtocol,
  formatLongDate,
  formatPrintProtocol,
  formatReportProtocol,
} from "../lib/format";
import { assignQueueItem } from "../services/adminService";
import type { QueuePriority, QueueTargetType } from "../types/admin";
import { REPORT_REASON_LABELS } from "../types/social";
import { REPORT_TARGET_LABELS } from "../lib/reportStatus";

const cardClass = "rounded-xl border border-line bg-card p-6";

const PRINT_DISTRIBUTION = [
  { status: "requested", label: "Aguardando cotação" },
  { status: "quoted", label: "Aguardando pagamento" },
  { status: "paid", label: "Pagas, aguardando produção" },
  { status: "in_production", label: "Em produção" },
  { status: "shipped", label: "Enviadas" },
];

const PRIORITY_INFO: Record<
  QueuePriority,
  { label: string; tone: "warning" | "blue" | "neutral"; rank: number }
> = {
  high: { label: "Alta", tone: "warning", rank: 0 },
  deadline: { label: "Prazo", tone: "blue", rank: 1 },
  normal: { label: "Normal", tone: "neutral", rank: 2 },
};

type QueueRow = {
  key: string;
  targetType: QueueTargetType;
  targetId: string;
  priority: QueuePriority;
  assignee: { id: string; name: string } | null;
  protocol: string;
  summary: string;
  situation: string;
  action: string;
  to: string;
  createdAt: string;
};

const AdminOverviewPage = () => {
  const navigate = useNavigate();
  const { overview, loading, error, refresh } = useAdminOverview();
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  const handleAssume = async (
    targetType: QueueTargetType,
    targetId: string,
  ) => {
    setAssigning(true);
    setAssignError(null);

    try {
      await assignQueueItem(targetType, targetId, "me");
      refresh();
    } catch (err) {
      setAssignError(
        getErrorMessage(err, "Não foi possível assumir este item."),
      );
    } finally {
      setAssigning(false);
    }
  };

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
            Visão geral da administração
          </h1>
          <p className="text-[15px] text-ink-muted">
            Operação Fabrix
            {overview &&
              ` • atualizado em ${formatLongDate(overview.loadedAt)}`}
          </p>
        </div>
        <Button variant="secondary" disabled={loading} onClick={refresh}>
          {loading ? "Atualizando..." : "Atualizar painel"}
        </Button>
      </div>

      {assignError && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {assignError}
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

      {!overview && loading && (
        <p role="status" className="text-sm text-ink-muted">
          Carregando painel...
        </p>
      )}

      {overview &&
        (() => {
          const { applications, reports, users, prints, models } = overview;
          const printsInProgress = ["paid", "in_production", "shipped"].reduce(
            (sum, status) => sum + prints.byStatus[status],
            0,
          );
          const sellers = users.sellers;

          const cards = [
            {
              label: "Solicitações",
              value: applications.total,
              hint: "de vendedor aguardam análise",
              to: "/admin/vendedores",
            },
            {
              label: "Denúncias",
              value: reports.total,
              hint: "pendentes de análise",
              to: "/admin/denuncias",
            },
            {
              label: "Usuários",
              value: users.total,
              hint: `${sellers} ${sellers === 1 ? "vendedor" : "vendedores"}`,
              to: "/admin/usuarios",
            },
            {
              label: "Impressões",
              value: prints.byStatus.requested,
              hint: `aguardam cotação • ${printsInProgress} em andamento`,
              to: "/admin/impressoes",
            },
          ];

          // Prioridade e depois a mais antiga: cada fila já vem ordenada assim
          // da API; aqui só se intercalam as três.
          const queue: QueueRow[] = [
            ...applications.items.map((app) => ({
              key: `sol-${app.id}`,
              targetType: "seller_application" as const,
              targetId: app.id,
              priority: app.priority,
              assignee: app.assignee,
              protocol: formatApplicationProtocol({
                id: app.id,
                protocol: app.protocol,
                createdAt: app.createdAt,
              }),
              summary: `${app.storeName ?? "—"} • ${app.user?.name ?? "—"}`,
              situation: "Aguardando análise",
              action: "Analisar solicitação",
              to: `/admin/vendedores/${app.id}`,
              createdAt: app.createdAt,
            })),
            ...reports.items.map((report) => ({
              key: `den-${report.id}`,
              targetType: "content_report" as const,
              targetId: report.id,
              priority: report.priority,
              assignee: report.assignee,
              protocol: formatReportProtocol(report.id, report.createdAt),
              summary: `${REPORT_TARGET_LABELS[report.targetType]} • ${REPORT_REASON_LABELS[report.reason]}`,
              situation: "Pendente",
              action: "Analisar denúncia",
              to: `/admin/denuncias/${report.id}`,
              createdAt: report.createdAt,
            })),
            ...prints.items.map((print) => ({
              key: `imp-${print.id}`,
              targetType: "print_request" as const,
              targetId: print.id,
              priority: print.priority,
              assignee: print.assignee,
              protocol: formatPrintProtocol(print.id, print.createdAt),
              summary: `${print.digitalModel?.title ?? "Arquivo próprio"} • ${print.quantity} un.`,
              situation: "Aguardando cotação",
              action: "Gerenciar impressão",
              to: `/admin/impressoes/${print.id}`,
              createdAt: print.createdAt,
            })),
          ].sort(
            (a, b) =>
              PRIORITY_INFO[a.priority].rank - PRIORITY_INFO[b.priority].rank ||
              a.createdAt.localeCompare(b.createdAt),
          );

          return (
            <>
              <Notice
                compact
                icon={<Info size={20} className="text-action" aria-hidden />}
                title="Priorize o que precisa de atenção"
              >
                {applications.total} solicitações de vendedor, {reports.total}{" "}
                denúncias e {prints.byStatus.requested} impressões aguardam a
                equipe.
              </Notice>

              <section aria-label="Resumo" className="grid grid-cols-4 gap-4">
                {cards.map((card) => (
                  <Link
                    key={card.label}
                    to={card.to}
                    className={`${cardClass} flex flex-col gap-3 hover:border-action`}
                  >
                    <p className="text-[13px] text-ink-muted">{card.label}</p>
                    <p className="text-[32px] leading-none font-bold text-ink">
                      {card.value.toLocaleString("pt-BR")}
                    </p>
                    <p className="text-xs text-ink-muted">{card.hint}</p>
                  </Link>
                ))}
              </section>

              <section className={`${cardClass} flex flex-col gap-4`}>
                <h2 className="text-xl font-semibold text-ink">
                  Filas urgentes
                </h2>
                {queue.length === 0 ? (
                  <p className="text-[13px] text-ink-muted">
                    Nenhuma pendência. Tudo em dia!
                  </p>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs text-ink-muted">
                      <tr className="border-b border-line">
                        <th className="pb-3 font-semibold">Fila / protocolo</th>
                        <th className="pb-3 font-semibold">Resumo</th>
                        <th className="pb-3 font-semibold">Situação</th>
                        <th className="pb-3 font-semibold">Prioridade</th>
                        <th className="pb-3 font-semibold">Responsável</th>
                        <th className="pb-3 font-semibold">Ação</th>
                      </tr>
                    </thead>
                    <tbody>
                      {queue.map((row) => (
                        <tr
                          key={row.key}
                          className="border-b border-line last:border-0"
                        >
                          <td className="py-3 font-semibold text-ink">
                            {row.protocol}
                          </td>
                          <td className="py-3 text-ink">{row.summary}</td>
                          <td className="py-3 text-ink-muted">
                            {row.situation}
                          </td>
                          <td className="py-3">
                            <Badge tone={PRIORITY_INFO[row.priority].tone}>
                              {PRIORITY_INFO[row.priority].label}
                            </Badge>
                          </td>
                          <td className="py-3 text-ink">
                            {row.assignee ? (
                              row.assignee.name
                            ) : (
                              <button
                                type="button"
                                disabled={assigning}
                                onClick={() =>
                                  handleAssume(row.targetType, row.targetId)
                                }
                                className="font-semibold text-action disabled:opacity-60"
                              >
                                Assumir
                              </button>
                            )}
                          </td>
                          <td className="py-3">
                            <Link
                              to={row.to}
                              className="font-semibold text-action"
                            >
                              {row.action}
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>

              <div className="grid grid-cols-2 items-start gap-6">
                <section className={`${cardClass} flex flex-col gap-4`}>
                  <h2 className="text-xl font-semibold text-ink">
                    Distribuição das impressões
                  </h2>
                  <dl className="flex flex-col gap-3 text-[13px]">
                    {PRINT_DISTRIBUTION.map((item) => (
                      <div key={item.status} className="flex justify-between">
                        <dt className="text-ink-muted">{item.label}</dt>
                        <dd className="font-semibold text-ink">
                          {prints.byStatus[item.status]}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <div>
                    <Button
                      variant="secondary"
                      onClick={() => navigate("/admin/impressoes")}
                    >
                      Ver pedidos de impressão
                    </Button>
                  </div>
                </section>

                <section className={`${cardClass} flex flex-col gap-4`}>
                  <h2 className="text-xl font-semibold text-ink">
                    Modelos aguardando moderação
                  </h2>
                  {models.items.length === 0 ? (
                    <p className="text-[13px] text-ink-muted">
                      Nenhum modelo em análise.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-3">
                      {models.items.map((model) => (
                        <li key={model.id} className="text-[13px]">
                          <p className="font-semibold text-ink">
                            {model.title}
                          </p>
                          <p className="text-ink-muted">
                            {model.seller?.name ?? "Vendedor"}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="text-xs text-ink-muted">
                    {models.total} no total
                  </p>
                  <div>
                    <Button
                      variant="secondary"
                      onClick={() =>
                        navigate("/admin/modelos?status=pending_review")
                      }
                    >
                      Moderar modelos
                    </Button>
                  </div>
                </section>
              </div>
            </>
          );
        })()}
    </>
  );
};

export default AdminOverviewPage;
