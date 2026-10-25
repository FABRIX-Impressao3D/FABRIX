export type ConversationParticipant = {
  id: string;
  name: string;
  // Do lado de quem compra, o outro é o criador (e tem nome de loja).
  isCreator: boolean;
  storeName: string | null;
};

export type Conversation = {
  id: string;
  otherParticipant?: ConversationParticipant;
  // Modelo de onde a conversa foi aberta por último (pode não existir).
  digitalModel: {
    id: string;
    title: string;
    thumbnailUrl: string | null;
    priceCents: number;
    available: boolean;
  } | null;
  lastMessage: {
    body: string;
    sentByMe: boolean;
    createdAt: string;
  } | null;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
  unreadCount: number;
  // Bloqueio em qualquer direção: o histórico fica, o envio não.
  isBlocked: boolean;
};

export type ConversationDetail = Conversation & {
  messagesCount: number;
  blockedByMe: boolean;
  purchased: boolean;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  body: string;
  sender?: { id: string; name?: string };
  readAt: string | null;
  createdAt: string;
};

export type BlockedUser = {
  id: string;
  name: string;
  blockedAt: string;
};

// Eventos do Socket.IO (backend/src/realtime e conversationService).
export type MessageCreatedEvent = {
  conversationId: string;
  message: ChatMessage;
};

export type MessageDeletedEvent = {
  conversationId: string;
  messageId: string;
};

export type MessagesReadEvent = {
  conversationId: string;
  readByUserId: string;
  readAt: string;
};

export type TypingEvent = {
  conversationId: string;
  userId: string;
  typing: boolean;
};

export type PresenceEvent = {
  userId: string;
  online: boolean;
};
