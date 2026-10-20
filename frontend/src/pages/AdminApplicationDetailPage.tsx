import { Info } from "lucide-react";
import { useState } from "react";
import { useParams } from "react-router";
import ApplicationDecision from "../components/admin/ApplicationDecision";
import Badge from "../components/ui/Badge";
import Checkbox from "../components/ui/Checkbox";
import Notice from "../components/ui/Notice";
import useResource from "../hooks/useResource";
import { applicationStatusInfo } from "../lib/applicationStatus";
import {
  formatApplicationProtocol,
  formatDate,
  formatDateTime,
} from "../lib/format";
import {
  getSellerApplication,
  listSellerApplications,
} from "../services/adminService";

const cardClass = "rounded-xl border border-line bg-card p-6";

const CHECKS = [
  "Identificação e contato conferidos",
  "Apresentação coerente com a loja",
  "Portfólio avaliado",
  "Modelos próprios ou com licença",
];

const loadApplication = (id: string, signal: AbortSignal) =>
  getSellerApplication(id, signal);
const loadAll = (_: null, signal: AbortSignal) =>
  listSellerApplications(undefined, signal);

const AdminApplicationDetailPage = () => {
  const { id = "" } = useParams();
  const {
    data: application,
    loading,
    error,
    refresh,
  } = useResource(
    loadApplication,
    id,
    "Não foi possível carregar a solicitação.",
  );
  const { data: all, refresh: refreshAll } = useResource(loadAll, null, "");

  const [notice, setNotice] = useState<string | null>(null);

  if (loading && !application) {
    return (
      <p role="status" className="text-sm text-ink-muted">
        Carregando solicitação...
      </p>
    );
  }
  if (error || !application) {
    return (
      <p
        role="alert"
        className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
      >
        {error ?? "Solicitação não encontrada."}
      </p>
    );
  }

  const status = applicationStatusInfo[application.status];
  const protocol = formatApplicationProtocol(
    application.id,
    application.createdAt,
  );
  const history = (all ?? []).filter(
    (item) => item.userId === application.userId,
  );

  const handleDecided = (message: string) => {
    setNotice(message);
    refresh();
    refreshAll();
  };

  return (
    <>
      <div className="flex flex-col gap-3">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Analisar {application.storeName}
        </h1>
        <p className="text-[15px] text-ink-muted">
          {protocol} • {application.user?.name ?? "—"} • Recebida em{" "}
          {formatDate(application.createdAt)}
        </p>
        <div>
          <Badge tone={status.tone}>{status.label}</Badge>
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
          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">
              Identificação e contato
            </h2>
            <dl className="flex flex-col gap-3 text-[13px]">
              {[
                ["Solicitante", application.user?.name ?? "—"],
                ["Loja", application.storeName],
                ["Contato", application.user?.email ?? "—"],
                [
                  "Vendedor hoje",
                  application.user?.sellerAuthorized ? "Sim" : "Não",
                ],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-ink-muted">{label}</dt>
                  <dd className="text-right text-ink">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-[13px] whitespace-pre-line text-ink-muted">
              {application.bio}
            </p>
          </section>

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">Portfólio</h2>
            {application.portfolioUrl ? (
              <a
                href={application.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[13px] font-semibold break-all text-action"
              >
                {application.portfolioUrl} →
              </a>
            ) : (
              <p className="text-[13px] text-ink-muted">
                O solicitante não informou portfólio.
              </p>
            )}
          </section>

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">
              Checagens da equipe
            </h2>
            {CHECKS.map((check) => (
              <Checkbox key={check} label={check} />
            ))}
            <p className="text-xs text-ink-muted">
              Apoio para a análise: as marcações não são salvas.
            </p>
          </section>

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">
              Histórico do solicitante
            </h2>
            <ul className="flex flex-col gap-3">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="border-b border-line pb-3 text-[13px] last:border-0 last:pb-0"
                >
                  <p className="text-ink">
                    <span className="font-semibold">
                      {formatApplicationProtocol(item.id, item.createdAt)}
                    </span>
                    {" • "}
                    {formatDateTime(item.createdAt)} •{" "}
                    {applicationStatusInfo[item.status].label}
                    {item.id === application.id && " (esta)"}
                  </p>
                  {item.rejectionReason && (
                    <p className="text-ink-muted">
                      Ajustes pedidos: {item.rejectionReason}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          {application.status === "pending" ? (
            <ApplicationDecision
              application={application}
              onDecided={handleDecided}
            />
          ) : (
            <section className={`${cardClass} flex flex-col gap-3`}>
              <h2 className="text-xl font-semibold text-ink">
                Decisão registrada
              </h2>
              <Badge tone={status.tone} className="self-start">
                {status.label}
              </Badge>
              {application.reviewedAt && (
                <p className="text-[13px] text-ink-muted">
                  Em {formatDateTime(application.reviewedAt)}.
                </p>
              )}
              {application.rejectionReason && (
                <p className="text-[13px] whitespace-pre-line text-ink">
                  {application.rejectionReason}
                </p>
              )}
            </section>
          )}

          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="Como funciona"
          >
            Aprovar libera o acesso de vendedor na hora. Pedir ajustes mostra a
            justificativa ao solicitante, que pode corrigir e enviar uma nova
            solicitação.
          </Notice>
        </aside>
      </div>
    </>
  );
};

export default AdminApplicationDetailPage;
