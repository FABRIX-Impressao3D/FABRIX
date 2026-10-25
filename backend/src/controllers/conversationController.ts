import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { Conversation } from "../models/Conversation";
import { ConversationMessage } from "../models/ConversationMessage";
import { DigitalModel } from "../models/DigitalModel";
import { User } from "../models/User";
import {
  ConversationService,
  LastMessage,
} from "../services/conversationService";
import { requireTrimmedString, requireUuid } from "../validation/input";

export class ConversationController {
  private readonly conversationService = new ConversationService();

  private getUserId(req: AuthenticatedRequest) {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    return req.userId;
  }

  private serializeConversation(
    conversation: Conversation,
    userId: string,
    extras: {
      unreadCount?: number;
      isBlocked?: boolean;
      lastMessage?: LastMessage | null;
      storeNames?: Map<string, string>;
    } = {},
  ) {
    const user = conversation.get("user") as User | undefined;
    const creator = conversation.get("creator") as User | undefined;
    const model = conversation.get("digitalModel") as
      | DigitalModel
      | null
      | undefined;

    // Quem iniciou a conversa (userId) fala com o criador; o criador responde.
    const otherIsCreator = conversation.userId === userId;
    const otherParticipant = otherIsCreator ? creator : user;

    return {
      id: conversation.id,
      otherParticipant: otherParticipant
        ? {
            id: otherParticipant.id,
            name: otherParticipant.name,
            isCreator: otherIsCreator,
            storeName: otherIsCreator
              ? (extras.storeNames?.get(otherParticipant.id) ?? null)
              : null,
          }
        : undefined,
      digitalModel: model
        ? {
            id: model.id,
            title: model.title,
            thumbnailUrl: model.thumbnailUrl,
            priceCents: model.priceCents,
            available: model.status === "published",
          }
        : null,
      lastMessage: extras.lastMessage
        ? {
            body: extras.lastMessage.body.slice(0, 140),
            sentByMe: extras.lastMessage.senderId === userId,
            createdAt: extras.lastMessage.createdAt,
          }
        : null,
      lastMessageAt: conversation.lastMessageAt,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
      unreadCount: extras.unreadCount ?? 0,
      // true quando há bloqueio entre os dois: o histórico continua visível,
      // mas ninguém consegue enviar mensagens.
      isBlocked: extras.isBlocked ?? false,
    };
  }

  private serializeMessage(message: ConversationMessage) {
    const sender = message.get("sender") as User | undefined;

    return {
      id: message.id,
      conversationId: message.conversationId,
      body: message.body,
      sender: sender
        ? {
            id: sender.id,
            name: sender.name,
          }
        : undefined,
      readAt: message.readAt,
      createdAt: message.createdAt,
    };
  }

  // Detalhe usado no painel "Sobre a conversa" e logo depois de abrir uma.
  private async serializeDetail(conversationId: string, userId: string) {
    const detail = await this.conversationService.getConversation(
      conversationId,
      userId,
    );

    return {
      ...this.serializeConversation(detail.conversation, userId, {
        unreadCount: detail.unreadCount,
        isBlocked: detail.isBlocked,
        lastMessage: detail.lastMessage,
        storeNames: detail.storeNames,
      }),
      messagesCount: detail.messagesCount,
      // Só quem bloqueou pode desbloquear pela conversa.
      blockedByMe: detail.blockedByMe,
      purchased: detail.purchased,
    };
  }

  public openConversation = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const creatorId = requireUuid(
      req.params.creatorId,
      "Identificador do criador inválido.",
    );

    // Opcional: o modelo de onde a pessoa abriu a conversa.
    const digitalModelId =
      req.body?.digitalModelId === undefined || req.body.digitalModelId === null
        ? null
        : requireUuid(req.body.digitalModelId, "Identificador do modelo inválido.");

    const userId = this.getUserId(req);

    const { conversation, created } =
      await this.conversationService.openConversation(
        userId,
        creatorId,
        digitalModelId,
      );

    return res.status(created ? 201 : 200).json({
      data: await this.serializeDetail(conversation.id, userId),
    });
  };

  public getConversation = async (req: AuthenticatedRequest, res: Response) => {
    const conversationId = requireUuid(
      req.params.id,
      "Identificador da conversa inválido.",
    );

    return res.status(200).json({
      data: await this.serializeDetail(conversationId, this.getUserId(req)),
    });
  };

  public getConversations = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const page = Number(req.query.page);
    const limit = Number(req.query.limit);
    const userId = this.getUserId(req);

    const result = await this.conversationService.getConversations(
      userId,
      Number.isInteger(page) && page >= 1 ? page : 1,
      Number.isInteger(limit) && limit >= 1 && limit <= 100 ? limit : 20,
    );

    return res.status(200).json({
      data: result.items.map((conversation) =>
        this.serializeConversation(conversation, userId, {
          unreadCount: result.unreadCounts[conversation.id] ?? 0,
          isBlocked: result.blockedConversationIds.includes(conversation.id),
          lastMessage: result.lastMessages.get(conversation.id) ?? null,
          storeNames: result.storeNames,
        }),
      ),
      pagination: result.pagination,
    });
  };

  public getMessages = async (req: AuthenticatedRequest, res: Response) => {
    const conversationId = requireUuid(
      req.params.id,
      "Identificador da conversa inválido.",
    );

    const page = Number(req.query.page);
    const limit = Number(req.query.limit);

    const result = await this.conversationService.getMessages(
      conversationId,
      this.getUserId(req),
      Number.isInteger(page) && page >= 1 ? page : 1,
      Number.isInteger(limit) && limit >= 1 && limit <= 100 ? limit : 50,
    );

    return res.status(200).json({
      data: result.items.map((message) => this.serializeMessage(message)),
      pagination: result.pagination,
    });
  };

  public sendMessage = async (req: AuthenticatedRequest, res: Response) => {
    const conversationId = requireUuid(
      req.params.id,
      "Identificador da conversa inválido.",
    );

    const body = requireTrimmedString(
      req.body.body,
      "A mensagem não pode estar vazia.",
    );

    if (body.length > 2000) {
      throw new AppError("A mensagem pode ter no máximo 2000 caracteres.", 400);
    }

    const message = await this.conversationService.sendMessage(
      conversationId,
      this.getUserId(req),
      body,
    );

    return res.status(201).json({
      data: this.serializeMessage(message),
    });
  };

  public deleteMessage = async (req: AuthenticatedRequest, res: Response) => {
    const conversationId = requireUuid(
      req.params.id,
      "Identificador da conversa inválido.",
    );

    const messageId = requireUuid(
      req.params.messageId,
      "Identificador da mensagem inválido.",
    );

    const message = await this.conversationService.deleteMessage(
      conversationId,
      messageId,
      this.getUserId(req),
    );

    return res.status(200).json({
      data: {
        id: message.id,
        deletedAt: message.deletedAt,
      },
    });
  };

  public markMessagesAsRead = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const conversationId = requireUuid(
      req.params.id,
      "Identificador da conversa inválido.",
    );

    const markedAsRead = await this.conversationService.markMessagesAsRead(
      conversationId,
      this.getUserId(req),
    );

    return res.status(200).json({
      data: { markedAsRead },
    });
  };
}
