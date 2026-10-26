import { Info } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import SupportStatusPanel from "../components/admin/SupportStatusPanel";
import Badge from "../components/ui/Badge";
import Notice from "../components/ui/Notice";
import useResource from "../hooks/useResource";
import { formatDateTime } from "../lib/format";
import {
  describeStatusChange,
  SUPPORT_STATUS_INFO,
  SUPPORT_SUBJECT_LABELS,
} from "../lib/supportStatus";
import { getSupportRequest } from "../services/adminService";

const cardClass = "rounded-xl border border-line bg-card p-6";

const loadRequest = (id: string, signal: AbortSignal) =>
  getSupportRequest(id, signal);

const AdminSupportDetailPage = () => {
  const { id = "" } = useParams();
  const {
    data: request,
    loading,
    error,
    refresh,
  } = useResource(loadRequest, id, "Não foi possível carregar o chamado.");

  const [notice, setNotice] = useState<string | null>(null);

  if (loading && !request) {
    return (
      <p role="status" className="text-sm text-ink-muted">
        Carregando chamado...
      </p>
    );
  }
  if (error || !request) {
    return (
      <p
        role="alert"
        className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
      >
        {error ?? "Chamado não encontrado."}
      </p>
    );
  }

  const info = SUPPORT_STATUS_INFO[request.status];

  const details = [
    ["Assunto", SUPPORT_SUBJECT_LABELS[request.subject]],
    ["Pedido informado", request.orderReference ?? "—"],
    ["Recebido em", formatDateTime(request.createdAt)],
  ];

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Chamado {request.protocol}
        </h1>
        <p className="text-[15px] text-ink-muted">
          {SUPPORT_SUBJECT_LABELS[request.subject]} • enviado por {request.name}
        </p>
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
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-semibold text-ink">Mensagem</h2>
              <Badge tone={info.tone}>{info.label}</Badge>
            </div>
            <dl className="flex flex-col gap-3 text-[13px]">
              {details.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-ink-muted">{label}</dt>
                  <dd className="text-right text-ink">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="h-px bg-line" />
            <p className="text-[15px] whitespace-pre-line text-ink">
              {request.message}
            </p>
          </section>

          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">Histórico</h2>
            {request.history.length === 0 ? (
              <p className="text-[13px] text-ink-muted">
                Nenhuma mudança ainda: o chamado está como chegou.
              </p>
            ) : (
              <ol className="flex flex-col gap-3">
                {request.history.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-col gap-1 rounded-lg border border-line p-3"
                  >
                    <p className="text-xs text-ink-muted">
                      <span className="font-semibold text-ink">
                        {entry.actor?.name ?? "Administrador removido"}
                      </span>{" "}
                      • {formatDateTime(entry.createdAt)}
                    </p>
                    <p className="text-sm text-ink">
                      {describeStatusChange(entry.metadata)}
                    </p>
                    {typeof entry.metadata.note === "string" && (
                      <p className="text-[13px] whitespace-pre-line text-ink-muted">
                        {entry.metadata.note}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">Quem escreveu</h2>
            <div>
              <p className="text-sm font-semibold text-ink">{request.name}</p>
              <p className="text-[13px] text-ink-muted">{request.email}</p>
            </div>
            {request.account ? (
              <>
                {request.account.email !== request.email && (
                  <p className="text-xs text-ink-muted">
                    E-mail da conta: {request.account.email}
                  </p>
                )}
                <Link
                  to={`/admin/usuarios/${request.account.id}`}
                  className="text-[13px] font-semibold text-action"
                >
                  Ver conta de {request.account.name} →
                </Link>
              </>
            ) : (
              <p className="text-xs text-ink-muted">
                Visitante sem login (ou conta apagada depois do envio).
              </p>
            )}
            <p className="text-xs text-ink-muted">
              Autorizou o uso dos dados em {formatDateTime(request.consentedAt)}
              .
            </p>
          </section>

          <SupportStatusPanel
            request={request}
            onChanged={(message) => {
              setNotice(message);
              refresh();
            }}
          />

          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="Dados para esta resposta"
          >
            Use nome e e-mail apenas para responder a este contato, como a
            pessoa autorizou.
          </Notice>
        </aside>
      </div>
    </>
  );
};

export default AdminSupportDetailPage;
