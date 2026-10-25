import { useState } from "react";
import { Link } from "react-router";
import useNow from "../../hooks/useNow";
import { getInitials } from "../../lib/format";
import { formatConversationTime, participantName } from "../../lib/messages";
import type { Conversation } from "../../types/message";
import SearchField from "../ui/SearchField";

type ConversationListProps = {
  conversations: Conversation[] | null;
  activeId?: string;
  error: string | null;
};

const preview = (conversation: Conversation) => {
  if (conversation.isBlocked) return "Conversa bloqueada";
  if (!conversation.lastMessage) return "Sem mensagens ainda";
  return `${conversation.lastMessage.sentByMe ? "Você: " : ""}${conversation.lastMessage.body}`;
};

const ConversationList = ({
  conversations,
  activeId,
  error,
}: ConversationListProps) => {
  const now = useNow();
  const [search, setSearch] = useState("");
  const [onlyUnread, setOnlyUnread] = useState(false);

  const items = conversations ?? [];
  const unreadConversations = items.filter((item) => item.unreadCount > 0);
  const term = search.trim().toLowerCase();

  const visible = (onlyUnread ? unreadConversations : items).filter(
    (item) =>
      !term ||
      participantName(item.otherParticipant).toLowerCase().includes(term) ||
      Boolean(item.digitalModel?.title.toLowerCase().includes(term)),
  );

  const tabs = [
    { value: false, label: `Todas (${items.length})` },
    { value: true, label: `Não lidas (${unreadConversations.length})` },
  ];

  return (
    <section
      aria-label="Conversas"
      className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-card"
    >
      <div className="flex flex-col gap-4 border-b border-line p-4">
        <SearchField
          aria-label="Buscar conversa"
          placeholder="Nome do criador ou modelo"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div role="group" aria-label="Filtrar conversas" className="flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.label}
              type="button"
              aria-pressed={onlyUnread === tab.value}
              onClick={() => setOnlyUnread(tab.value)}
              className={`text-[15px] ${
                onlyUnread === tab.value
                  ? "font-semibold text-action"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <p role="alert" className="p-4 text-[13px] font-semibold text-warning">
          {error}
        </p>
      ) : !conversations ? (
        <p role="status" className="p-4 text-sm text-ink-muted">
          Carregando conversas...
        </p>
      ) : visible.length === 0 ? (
        <p className="p-4 text-[13px] text-ink-muted">
          {items.length === 0
            ? "Você ainda não tem conversas. Abra uma pelo perfil de um criador ou pela página de um modelo."
            : "Nenhuma conversa encontrada."}
        </p>
      ) : (
        <ul className="flex-1 overflow-y-auto">
          {visible.map((conversation) => {
            const name = participantName(conversation.otherParticipant);
            const active = conversation.id === activeId;
            const unread = conversation.unreadCount > 0;

            return (
              <li key={conversation.id} className="border-b border-line">
                <Link
                  to={`/mensagens/${conversation.id}`}
                  aria-current={active ? "page" : undefined}
                  className={`flex gap-3 px-4 py-3.5 ${
                    active ? "bg-blue-soft" : "hover:bg-page"
                  }`}
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-soft text-sm font-semibold text-action">
                    {getInitials(name)}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-ink">
                        {name}
                      </span>
                      <span
                        className={`flex shrink-0 items-center gap-1.5 text-xs ${
                          unread ? "font-semibold text-action" : "text-ink-muted"
                        }`}
                      >
                        {formatConversationTime(
                          conversation.lastMessageAt ?? conversation.createdAt,
                          now,
                        )}
                        {unread && (
                          <span
                            aria-label={`${conversation.unreadCount} não lidas`}
                            className="flex h-5 min-w-5 items-center justify-center rounded-full bg-action px-1.5 text-[11px] text-white"
                          >
                            {conversation.unreadCount}
                          </span>
                        )}
                      </span>
                    </span>
                    {conversation.digitalModel && (
                      <span className="truncate text-xs text-ink-muted">
                        Sobre: {conversation.digitalModel.title}
                      </span>
                    )}
                    <span
                      className={`truncate text-[13px] ${
                        unread ? "font-semibold text-ink" : "text-ink-muted"
                      }`}
                    >
                      {preview(conversation)}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default ConversationList;
