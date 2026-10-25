import { Box } from "lucide-react";
import { Link } from "react-router";
import { formatDateTime } from "../../lib/format";
import { modelStatusInfo } from "../../lib/modelStatus";
import { COMMENT_STATUS_LABELS } from "../../lib/reportStatus";
import type { ReportTarget } from "../../types/admin";
import Badge from "../ui/Badge";

const cardClass = "rounded-xl border border-line bg-card p-6";

type ReportedContentProps = {
  target: ReportTarget | null;
};

const ReportedContent = ({ target }: ReportedContentProps) => {
  if (!target) {
    return (
      <section className={`${cardClass} flex flex-col gap-3`}>
        <h2 className="text-xl font-semibold text-ink">Conteúdo reportado</h2>
        <p className="text-[13px] text-ink-muted">
          O conteúdo não existe mais. Você ainda pode registrar a decisão.
        </p>
      </section>
    );
  }

  // Conversa privada: só aparece aqui porque foi denunciada.
  if (target.type === "message") {
    const messages = target.context ?? [
      {
        id: target.id,
        body: target.body,
        createdAt: target.createdAt,
        deleted: target.deleted,
        sender: target.sender,
        reported: true,
      },
    ];

    return (
      <section className={`${cardClass} flex flex-col gap-4`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-ink">Conversa denunciada</h2>
          {target.deleted && <Badge tone="warning">Mensagem removida</Badge>}
        </div>
        <p className="text-[13px] text-ink-muted">
          Mensagem privada de {target.sender?.name ?? "usuário removido"} em{" "}
          {formatDateTime(target.createdAt)}. As anteriores aparecem como
          contexto; a denunciada está destacada.
        </p>
        <ol className="flex flex-col gap-3">
          {messages.map((message) => (
            <li
              key={message.id}
              className={`flex flex-col gap-1 rounded-lg border p-3 ${
                message.reported ? "border-warning bg-warning-soft" : "border-line"
              }`}
            >
              <p className="text-xs text-ink-muted">
                <span className="font-semibold text-ink">
                  {message.sender?.name ?? "Usuário removido"}
                </span>{" "}
                • {formatDateTime(message.createdAt)}
                {message.deleted && " • apagada"}
                {message.reported && " • denunciada"}
              </p>
              <p className="text-sm whitespace-pre-line text-ink">
                {message.body}
              </p>
            </li>
          ))}
        </ol>
        <p className="text-xs text-ink-muted">
          Conteúdo privado entre duas pessoas: use apenas para esta análise.
        </p>
      </section>
    );
  }

  const model = target.type === "comment" ? target.digitalModel : target;

  return (
    <section className={`${cardClass} flex flex-col gap-4`}>
      <h2 className="text-xl font-semibold text-ink">Conteúdo reportado</h2>

      {target.type === "comment" ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-ink">
              {target.author?.name ?? "Autor removido"} •{" "}
              {formatDateTime(target.createdAt)}
            </p>
            {target.status !== "active" && (
              <Badge tone="warning">
                {COMMENT_STATUS_LABELS[target.status]}
              </Badge>
            )}
          </div>
          <blockquote className="text-[15px] whitespace-pre-line text-ink">
            “{target.body}”
          </blockquote>
        </>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <p className="text-[15px] font-semibold text-ink">{target.title}</p>
          <Badge tone={modelStatusInfo[target.status].tone}>
            {modelStatusInfo[target.status].label}
          </Badge>
        </div>
      )}

      {model && (
        <>
          <dl className="flex flex-col gap-3 text-[13px]">
            {target.type === "comment" && (
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Contexto</dt>
                <dd className="text-right text-ink">
                  Comentário no modelo {model.title}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Autor do modelo</dt>
              <dd className="text-right text-ink">
                {model.seller?.name ?? "—"}
              </dd>
            </div>
          </dl>

          <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-blue-soft">
            {model.thumbnailUrl ? (
              <img
                src={model.thumbnailUrl}
                alt=""
                className="size-full object-cover"
              />
            ) : (
              <Box size={56} className="text-action/40" aria-hidden />
            )}
          </div>

          {model.status === "published" ? (
            <Link
              to={`/produto/${model.id}`}
              target="_blank"
              className="text-[13px] font-semibold text-action"
            >
              Ver modelo no catálogo →
            </Link>
          ) : (
            <p className="text-xs text-ink-muted">
              O modelo não está público (
              {modelStatusInfo[model.status].label.toLowerCase()}).
            </p>
          )}
        </>
      )}
    </section>
  );
};

export default ReportedContent;
