import { Info } from "lucide-react";
import { Link, useNavigate } from "react-router";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import useAdminOverview from "../hooks/useAdminOverview";
import {
  formatApplicationProtocol,
  formatLongDate,
  formatPrintProtocol,
  formatReportProtocol,
} from "../lib/format";
import { REPORT_REASON_LABELS } from "../types/social";

const cardClass = "rounded-xl border border-line bg-card p-6";

const TARGET_LABELS = {
  comment: "Comentário",
  message: "Mensagem",
  model: "Modelo",
} as const;

const PRINT_DISTRIBUTION = [
  { status: "requested", label: "Aguardando cotação" },
  { status: "quoted", label: "Aguardando pagamento" },
  { status: "paid", label: "Pagas, aguardando produção" },
  { status: "in_production", label: "Em produção" },
  { status: "shipped", label: "Enviadas" },
];

type QueueRow = {
  key: string;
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

          // A mais antiga primeiro: é a que espera há mais tempo.
          const queue: QueueRow[] = [
            ...applications.items.map((app) => ({
              key: `sol-${app.id}`,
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
              protocol: formatReportProtocol(report.id, report.createdAt),
              summary: `${TARGET_LABELS[report.targetType]} • ${REPORT_REASON_LABELS[report.reason]}`,
              situation: "Pendente",
              action: "Analisar denúncia",
              to: `/admin/denuncias/${report.id}`,
              createdAt: report.createdAt,
            })),
            ...prints.items.map((print) => ({
              key: `imp-${print.id}`,
              protocol: formatPrintProtocol(print.id, print.createdAt),
              summary: `${print.digitalModel?.title ?? "Arquivo próprio"} • ${print.quantity} un.`,
              situation: "Aguardando cotação",
              action: "Gerenciar impressão",
              to: `/admin/impressoes/${print.id}`,
              createdAt: print.createdAt,
            })),
          ].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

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
                      onClick={() => navigate("/admin/modelos")}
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
