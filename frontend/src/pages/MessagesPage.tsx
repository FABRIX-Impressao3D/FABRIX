import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import BlockDialog from "../components/messages/BlockDialog";
import ChatThread from "../components/messages/ChatThread";
import ConversationAside from "../components/messages/ConversationAside";
import ConversationList from "../components/messages/ConversationList";
import Breadcrumb from "../components/ui/Breadcrumb";
import Button from "../components/ui/Button";
import Container from "../components/ui/Container";
import { useAuth } from "../contexts/AuthContext";
import useConversations from "../hooks/useConversations";
import useResource from "../hooks/useResource";
import { getErrorMessage } from "../lib/api";
import { participantName } from "../lib/messages";
import { useReconnect, useRealtime, useSocketEvent } from "../lib/realtime";
import {
  blockUser,
  getConversation,
  unblockUser,
} from "../services/messageService";
import type { MessageCreatedEvent } from "../types/message";
import { useConfirm } from "../contexts/ConfirmContext";

const loadDetail = (id: string | null, signal: AbortSignal) =>
  id ? getConversation(id, signal) : Promise.resolve(null);

const MessagesPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  useRealtime(true);

  const {
    conversations,
    error: listError,
    reload,
    update,
  } = useConversations();
  const detail = useResource(
    loadDetail,
    id ?? null,
    "Conversa não encontrada.",
  );

  const [blocking, setBlocking] = useState(false);
  const [blockBusy, setBlockBusy] = useState(false);
  const [blockError, setBlockError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const confirm = useConfirm();

  // Sem conversa na URL, abre a mais recente.
  useEffect(() => {
    if (!id && conversations && conversations.length > 0) {
      navigate(`/mensagens/${conversations[0].id}`, { replace: true });
    }
  }, [id, conversations, navigate]);

  // Nova mensagem: a conversa sobe na lista com a prévia; conta como não lida
  // se não for minha nem da conversa aberta.
  useSocketEvent<MessageCreatedEvent>(
    "conversation:message-created",
    (event) => {
      if (!conversations?.some((item) => item.id === event.conversationId)) {
        reload();
        return;
      }

      const mine = event.message.sender?.id === user?.id;

      update((items) => {
        const current = items.find((item) => item.id === event.conversationId);
        if (!current) return items;

        const changed = {
          ...current,
          lastMessage: {
            body: event.message.body.slice(0, 140),
            sentByMe: mine,
            createdAt: event.message.createdAt,
          },
          lastMessageAt: event.message.createdAt,
          unreadCount:
            mine || event.conversationId === id
              ? current.unreadCount
              : current.unreadCount + 1,
        };

        return [changed, ...items.filter((item) => item !== current)];
      });
    },
  );

  useSocketEvent("conversation:message-deleted", () => reload());

  useReconnect(() => {
    reload();
    detail.refresh();
  });

  const conversation =
    detail.data && detail.data.id === id ? detail.data : null;
  const other = conversation?.otherParticipant;
  const name = participantName(other);

  const handleRead = () =>
    update((items) =>
      items.map((item) =>
        item.id === id ? { ...item, unreadCount: 0 } : item,
      ),
    );

  const openBlock = () => {
    setBlockError(null);
    setBlocking(true);
  };

  const handleBlock = async (alsoReport: boolean) => {
    if (!conversation || !other) return;

    setBlockBusy(true);
    setBlockError(null);

    try {
      await blockUser(other.id);
      setBlocking(false);
      detail.refresh();
      reload();

      if (alsoReport) {
        navigate(`/denunciar/conversa/${conversation.id}`);
      } else {
        setNotice(
          `Bloqueio aplicado: você e ${name} não podem mais trocar mensagens.`,
        );
      }
    } catch (err) {
      setBlockError(getErrorMessage(err, "Não foi possível bloquear."));
    } finally {
      setBlockBusy(false);
    }
  };

  const handleUnblock = async () => {
    if (!other) return;
    const ok = await confirm({
      title: `Desbloquear ${name}?`,
      message: "Vocês voltam a poder trocar mensagens nesta conversa.",
      confirmLabel: "Desbloquear",
    });
    if (!ok) return;

    setNotice(null);
    try {
      await unblockUser(other.id);
      detail.refresh();
      reload();
      setNotice(`Desbloqueio feito: você e ${name} podem voltar a conversar.`);
    } catch (err) {
      setNotice(getErrorMessage(err, "Não foi possível desbloquear."));
    }
  };

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb
        items={[
          { label: "Início", to: "/" },
          { label: "Minha conta", to: "/conta" },
          { label: "Mensagens" },
        ]}
      />

      <div className="flex items-start justify-between gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
            Mensagens
          </h1>
          <p className="text-[15px] text-ink-muted">
            Converse com criadores sobre modelos, licenças e impressão. Novas
            mensagens chegam em tempo real.
          </p>
        </div>
        <Button variant="secondary" onClick={() => navigate("/notificacoes")}>
          Ir para notificações
        </Button>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-blue-soft px-4 py-3 text-[13px] font-semibold text-action"
        >
          {notice}
        </p>
      )}

      <div className="grid h-190 grid-cols-[320px_1fr_300px] items-stretch gap-6">
        <ConversationList
          conversations={conversations}
          activeId={id}
          error={listError}
        />

        {!id ? (
          <section className="flex items-center justify-center rounded-xl border border-line bg-card p-6">
            <p className="max-w-80 text-center text-[15px] text-ink-muted">
              {conversations && conversations.length === 0
                ? "Quando você falar com um criador, a conversa aparece aqui."
                : "Escolha uma conversa ao lado."}
            </p>
          </section>
        ) : detail.error ? (
          <section className="rounded-xl border border-line bg-card p-6">
            <p role="alert" className="text-sm font-semibold text-warning">
              {detail.error}
            </p>
          </section>
        ) : !conversation || !user ? (
          <section className="rounded-xl border border-line bg-card p-6">
            <p role="status" className="text-sm text-ink-muted">
              Carregando conversa...
            </p>
          </section>
        ) : (
          <ChatThread
            key={conversation.id}
            conversation={conversation}
            currentUserId={user.id}
            onRead={handleRead}
            onBlock={openBlock}
            onUnblock={handleUnblock}
          />
        )}

        <div className="overflow-y-auto">
          {conversation && (
            <ConversationAside
              conversation={conversation}
              onBlock={openBlock}
              onUnblock={handleUnblock}
            />
          )}
        </div>
      </div>

      {conversation && (
        <BlockDialog
          open={blocking}
          name={name}
          busy={blockBusy}
          error={blockError}
          onConfirm={handleBlock}
          onCancel={() => setBlocking(false)}
        />
      )}
    </Container>
  );
};

export default MessagesPage;
