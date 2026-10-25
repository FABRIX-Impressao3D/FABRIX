import { Box, Info } from "lucide-react";
import { Link } from "react-router";
import { formatDate, formatPrice } from "../../lib/format";
import { participantName } from "../../lib/messages";
import type { ConversationDetail } from "../../types/message";
import Notice from "../ui/Notice";

const cardClass = "rounded-xl border border-line bg-card p-6";

type ConversationAsideProps = {
  conversation: ConversationDetail;
  onBlock: () => void;
  onUnblock: () => void;
};

const ConversationAside = ({
  conversation,
  onBlock,
  onUnblock,
}: ConversationAsideProps) => {
  const name = participantName(conversation.otherParticipant);
  const model = conversation.digitalModel;

  const modelLine = model
    ? [
        name,
        formatPrice(model.priceCents),
        conversation.purchased && "comprado",
      ]
        .filter(Boolean)
        .join(" • ")
    : null;

  return (
    <aside className="flex flex-col gap-6">
      <section className={`${cardClass} flex flex-col gap-4`}>
        <h2 className="text-xl font-semibold text-ink">Sobre a conversa</h2>

        {model ? (
          <>
            <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-blue-soft">
              {model.thumbnailUrl ? (
                <img
                  src={model.thumbnailUrl}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <Box size={44} className="text-action/40" aria-hidden />
              )}
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-[15px] font-semibold text-ink">{model.title}</p>
              <p className="text-[13px] text-ink-muted">{modelLine}</p>
            </div>
          </>
        ) : (
          <p className="text-[13px] text-ink-muted">
            Conversa direta com {name}, sem um modelo específico.
          </p>
        )}

        <dl className="flex flex-col gap-3 text-[13px]">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Iniciada em</dt>
            <dd className="text-ink">{formatDate(conversation.createdAt)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Mensagens</dt>
            <dd className="text-ink">{conversation.messagesCount}</dd>
          </div>
        </dl>

        {model &&
          (model.available ? (
            <Link
              to={`/comunidade/modelos/${model.id}`}
              className="text-[13px] font-semibold text-action"
            >
              Ver modelo →
            </Link>
          ) : (
            <p className="text-xs text-ink-muted">
              Este modelo não está mais no catálogo.
            </p>
          ))}
      </section>

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="Converse com segurança"
      >
        Pagamentos e arquivos só ficam protegidos dentro da Fabrix. Não
        compartilhe dados pessoais ou de pagamento.
      </Notice>

      <section className={`${cardClass} flex flex-col gap-3`}>
        <h2 className="text-xl font-semibold text-ink">Precisa de ajuda?</h2>
        <Link
          to={`/denunciar/conversa/${conversation.id}`}
          className="text-[13px] font-semibold text-action"
        >
          Denunciar conversa
        </Link>
        {conversation.blockedByMe ? (
          <button
            type="button"
            onClick={onUnblock}
            className="self-start text-[13px] font-semibold text-ink hover:text-action"
          >
            Desbloquear {name}
          </button>
        ) : (
          !conversation.isBlocked && (
            <button
              type="button"
              onClick={onBlock}
              className="self-start text-[13px] font-semibold text-ink hover:text-action"
            >
              Bloquear {name}
            </button>
          )
        )}
        <p className="text-xs text-ink-muted">
          O bloqueio impede mensagens, comentários e novos seguidores entre
          vocês.
        </p>
      </section>
    </aside>
  );
};

export default ConversationAside;
