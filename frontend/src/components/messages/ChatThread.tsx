import { Trash2 } from "lucide-react";
import {
  Fragment,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type SubmitEvent,
} from "react";
import { useNavigate } from "react-router";
import useNow from "../../hooks/useNow";
import { getErrorMessage } from "../../lib/api";
import { formatEventTime, getInitials } from "../../lib/format";
import { messageDayLabel, participantName } from "../../lib/messages";
import { socket, useReconnect, useSocketEvent } from "../../lib/realtime";
import {
  deleteMessage,
  listMessages,
  markConversationRead,
  sendMessage,
} from "../../services/messageService";
import type {
  ChatMessage,
  ConversationDetail,
  MessageCreatedEvent,
  MessageDeletedEvent,
  MessagesReadEvent,
  PresenceEvent,
  TypingEvent,
} from "../../types/message";
import Button from "../ui/Button";
import { useConfirm } from "../../contexts/ConfirmContext";

const PAGE_SIZE = 30;
// Sem digitar por este tempo, avisa que parou.
const TYPING_IDLE_MS = 3000;
// "digitando..." some sozinho se o aviso de parada se perder.
const TYPING_SHOW_MS = 6000;

type WatchAck = { ok: boolean; online?: boolean };

type ChatThreadProps = {
  conversation: ConversationDetail;
  currentUserId: string;
  onRead: () => void;
  onBlock: () => void;
  onUnblock: () => void;
};

// A resposta do envio e o evento do socket trazem a mesma mensagem.
const appendUnique = (list: ChatMessage[], message: ChatMessage) =>
  list.some((item) => item.id === message.id) ? list : [...list, message];

const ChatThread = ({
  conversation,
  currentUserId,
  onRead,
  onBlock,
  onUnblock,
}: ChatThreadProps) => {
  const navigate = useNavigate();
  const now = useNow();
  const other = conversation.otherParticipant;
  const name = participantName(other);

  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [online, setOnline] = useState<boolean | null>(null);
  const [typing, setTyping] = useState(false);
  // Muda depois de uma reconexão: recarrega o que pode ter chegado.
  const [version, setVersion] = useState(0);

  const listRef = useRef<HTMLDivElement>(null);
  // Só rola até o fim se a pessoa já estava lá (não atrapalha quem lê o histórico).
  const nearBottom = useRef(true);
  // Distância até o fim antes de inserir mensagens antigas no topo.
  const keepFromBottom = useRef<number | null>(null);
  const typingSent = useRef(false);
  const timers = useRef<{
    idle?: ReturnType<typeof setTimeout>;
    hide?: ReturnType<typeof setTimeout>;
  }>({});

  const confirm = useConfirm();

  const markRead = () => {
    markConversationRead(conversation.id)
      .then(onRead)
      .catch(() => undefined);
  };

  const onFirstPage = useEffectEvent(() => markRead());

  useEffect(() => {
    const controller = new AbortController();

    listMessages(conversation.id, 1, PAGE_SIZE, controller.signal)
      .then((result) => {
        nearBottom.current = true;
        setMessages(result.items);
        setPage(1);
        setTotalPages(result.pagination.totalPages);
        onFirstPage();
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          getErrorMessage(err, "Não foi possível carregar as mensagens."),
        );
      });

    return () => controller.abort();
  }, [conversation.id, version]);

  // Acompanha a presença do outro lado enquanto a conversa está aberta.
  useEffect(() => {
    const watch = () =>
      socket.emit("conversation:watch", conversation.id, (ack: WatchAck) => {
        setOnline(
          ack.ok && !conversation.isBlocked ? Boolean(ack.online) : null,
        );
      });

    watch();
    socket.on("connect", watch);

    return () => {
      socket.off("connect", watch);
      socket.emit("conversation:unwatch");
    };
  }, [conversation.id, conversation.isBlocked]);

  useEffect(() => {
    const current = timers.current;
    return () => {
      clearTimeout(current.idle);
      clearTimeout(current.hide);
    };
  }, []);

  useReconnect(() => setVersion((value) => value + 1));

  useSocketEvent<MessageCreatedEvent>(
    "conversation:message-created",
    (event) => {
      if (event.conversationId !== conversation.id) return;

      setMessages((current) =>
        current ? appendUnique(current, event.message) : current,
      );

      if (event.message.sender?.id !== currentUserId) {
        setTyping(false);
        if (document.visibilityState === "visible") markRead();
      }
    },
  );

  useSocketEvent<MessageDeletedEvent>(
    "conversation:message-deleted",
    (event) => {
      if (event.conversationId !== conversation.id) return;
      setMessages(
        (current) =>
          current?.filter((message) => message.id !== event.messageId) ?? null,
      );
    },
  );

  useSocketEvent<MessagesReadEvent>("conversation:messages-read", (event) => {
    if (
      event.conversationId !== conversation.id ||
      event.readByUserId === currentUserId
    ) {
      return;
    }
    setMessages(
      (current) =>
        current?.map((message) =>
          message.sender?.id === currentUserId && !message.readAt
            ? { ...message, readAt: event.readAt }
            : message,
        ) ?? null,
    );
  });

  useSocketEvent<TypingEvent>("conversation:typing", (event) => {
    if (
      event.conversationId !== conversation.id ||
      event.userId === currentUserId
    ) {
      return;
    }
    setTyping(event.typing);
    clearTimeout(timers.current.hide);
    if (event.typing) {
      timers.current.hide = setTimeout(() => setTyping(false), TYPING_SHOW_MS);
    }
  });

  useSocketEvent<PresenceEvent>("presence:changed", (event) => {
    if (event.userId === other?.id && !conversation.isBlocked) {
      setOnline(event.online);
    }
  });

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || !messages) return;

    if (keepFromBottom.current !== null) {
      list.scrollTop = list.scrollHeight - keepFromBottom.current;
      keepFromBottom.current = null;
      return;
    }

    if (nearBottom.current) list.scrollTop = list.scrollHeight;
  }, [messages, typing]);

  const handleScroll = () => {
    const list = listRef.current;
    if (!list) return;
    nearBottom.current =
      list.scrollHeight - list.scrollTop - list.clientHeight < 80;
  };

  const loadOlder = async () => {
    setLoadingOlder(true);
    setError(null);
    try {
      const result = await listMessages(conversation.id, page + 1, PAGE_SIZE);
      const list = listRef.current;
      if (list) keepFromBottom.current = list.scrollHeight - list.scrollTop;

      setMessages((current) => {
        const known = new Set((current ?? []).map((message) => message.id));
        return [
          ...result.items.filter((message) => !known.has(message.id)),
          ...(current ?? []),
        ];
      });
      setPage(page + 1);
      setTotalPages(result.pagination.totalPages);
    } catch (err) {
      setError(
        getErrorMessage(err, "Não foi possível carregar as anteriores."),
      );
    } finally {
      setLoadingOlder(false);
    }
  };

  const stopTyping = () => {
    clearTimeout(timers.current.idle);
    if (typingSent.current) {
      socket.emit("conversation:typing", {
        conversationId: conversation.id,
        typing: false,
      });
      typingSent.current = false;
    }
  };

  const handleChange = (value: string) => {
    setBody(value);

    if (!typingSent.current && value.trim()) {
      socket.emit("conversation:typing", {
        conversationId: conversation.id,
        typing: true,
      });
      typingSent.current = true;
    }

    clearTimeout(timers.current.idle);
    timers.current.idle = setTimeout(stopTyping, TYPING_IDLE_MS);
  };

  const handleSend = async (event?: SubmitEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const text = body.trim();
    if (!text || sending) return;

    setSending(true);
    setError(null);
    try {
      const message = await sendMessage(conversation.id, text);
      stopTyping();
      nearBottom.current = true;
      setMessages((current) =>
        current ? appendUnique(current, message) : [message],
      );
      setBody("");
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível enviar a mensagem."));
    } finally {
      setSending(false);
    }
  };

  // Enter envia; Shift+Enter quebra a linha.
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void handleSend();
    }
  };

  const handleDelete = async (message: ChatMessage) => {
    const ok = await confirm({
      title: "Apagar esta mensagem?",
      message: "Ela some para você e para a outra pessoa.",
      confirmLabel: "Apagar mensagem",
      danger: true,
    });
    if (!ok) return;

    setError(null);
    try {
      await deleteMessage(conversation.id, message.id);
      setMessages(
        (current) => current?.filter((item) => item.id !== message.id) ?? null,
      );
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível apagar a mensagem."));
    }
  };

  const status = conversation.isBlocked
    ? "Conversa bloqueada"
    : typing
      ? "digitando..."
      : online
        ? "Online agora"
        : online === false
          ? "Offline"
          : "";

  return (
    <section
      aria-label={`Conversa com ${name}`}
      className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-card"
    >
      <header className="flex items-center gap-3 border-b border-line px-6 py-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blue-soft text-sm font-semibold text-action">
          {getInitials(name)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="truncate text-[17px] font-semibold text-ink">{name}</p>
          <p
            aria-live="polite"
            className={`flex items-center gap-1.5 text-[13px] ${
              online && !typing && !conversation.isBlocked
                ? "text-success"
                : "text-ink-muted"
            }`}
          >
            {online && !typing && !conversation.isBlocked && (
              <span aria-hidden className="size-2 rounded-full bg-success" />
            )}
            {status}
          </p>
        </div>
        {other?.isCreator && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/criadores/${other.id}`)}
          >
            Ver perfil
          </Button>
        )}
        {conversation.blockedByMe ? (
          <Button variant="secondary" size="sm" onClick={onUnblock}>
            Desbloquear
          </Button>
        ) : (
          !conversation.isBlocked && (
            <Button variant="secondary" size="sm" onClick={onBlock}>
              Bloquear
            </Button>
          )
        )}
      </header>

      <div
        ref={listRef}
        role="log"
        aria-label="Mensagens"
        onScroll={handleScroll}
        className="flex flex-1 flex-col gap-3 overflow-y-auto bg-page/60 px-6 py-5"
      >
        {page < totalPages && (
          <button
            type="button"
            disabled={loadingOlder}
            onClick={loadOlder}
            className="self-center text-[13px] font-semibold text-action disabled:opacity-60"
          >
            {loadingOlder ? "Carregando..." : "Carregar mensagens anteriores"}
          </button>
        )}

        {messages === null ? (
          !error && (
            <p role="status" className="text-sm text-ink-muted">
              Carregando mensagens...
            </p>
          )
        ) : messages.length === 0 ? (
          <p className="m-auto max-w-80 text-center text-[13px] text-ink-muted">
            Comece a conversa: tire dúvidas sobre o modelo, a licença ou a
            impressão.
          </p>
        ) : (
          messages.map((message, index) => {
            const mine = message.sender?.id === currentUserId;
            const day = messageDayLabel(message.createdAt, now);
            const newDay =
              index === 0 ||
              day !== messageDayLabel(messages[index - 1].createdAt, now);

            return (
              <Fragment key={message.id}>
                {newDay && (
                  <p className="flex items-center gap-3 text-xs text-ink-muted">
                    <span aria-hidden className="h-px flex-1 bg-line" />
                    {day}
                    <span aria-hidden className="h-px flex-1 bg-line" />
                  </p>
                )}
                <div
                  className={`group flex max-w-[78%] flex-col gap-1 ${
                    mine ? "items-end self-end" : "items-start self-start"
                  }`}
                >
                  <p
                    className={`rounded-xl px-4 py-3 text-sm wrap-break-word whitespace-pre-line ${
                      mine
                        ? "bg-action text-white"
                        : "border border-line bg-card text-ink"
                    }`}
                  >
                    {message.body}
                  </p>
                  <p className="flex items-center gap-2 text-xs text-ink-muted">
                    {mine && (
                      <button
                        type="button"
                        aria-label="Apagar mensagem"
                        onClick={() => handleDelete(message)}
                        className="opacity-0 group-hover:opacity-100 hover:text-warning focus-visible:opacity-100"
                      >
                        <Trash2 size={12} aria-hidden />
                      </button>
                    )}
                    {formatEventTime(message.createdAt)}
                    {mine && message.readAt && " • Lida"}
                  </p>
                </div>
              </Fragment>
            );
          })
        )}

        {typing && (
          <p className="text-xs text-ink-muted">{name} está digitando...</p>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mx-6 mt-3 rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      {conversation.isBlocked ? (
        <p className="border-t border-line px-6 py-4 text-[13px] text-ink-muted">
          {conversation.blockedByMe
            ? `Você bloqueou ${name}. Desbloqueie para voltar a conversar.`
            : "Não é possível enviar mensagens nesta conversa."}
        </p>
      ) : (
        <form
          onSubmit={handleSend}
          className="flex items-end gap-3 border-t border-line px-6 py-4"
        >
          <label htmlFor={`mensagem-${conversation.id}`} className="sr-only">
            Escreva uma mensagem
          </label>
          <textarea
            id={`mensagem-${conversation.id}`}
            rows={1}
            maxLength={2000}
            value={body}
            placeholder="Escreva uma mensagem..."
            onChange={(event) => handleChange(event.target.value)}
            onKeyDown={handleKeyDown}
            className="max-h-32 min-h-12 flex-1 resize-none rounded-lg border border-line bg-card px-4 py-3 text-sm text-ink outline-none placeholder:text-ink-muted focus:border-action focus:ring-2 focus:ring-action/20 disabled:opacity-60"
          />
          <Button type="submit" disabled={sending || !body.trim()}>
            {sending ? "Enviando..." : "Enviar"}
          </Button>
        </form>
      )}
    </section>
  );
};

export default ChatThread;
