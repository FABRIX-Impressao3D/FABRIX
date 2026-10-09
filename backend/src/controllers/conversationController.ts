import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { Conversation } from "../models/Conversation";
import { ConversationMessage } from "../models/ConversationMessage";
import { User } from "../models/User";
import { ConversationService } from "../services/conversationService";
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
    unreadCount = 0,
    isBlocked = false,
  ) {
    const user = conversation.get("user") as User | undefined;
    const creator = conversation.get("creator") as User | undefined;

    const otherParticipant = conversation.userId === userId ? creator : user;

    return {
      id: conversation.id,
      otherParticipant: otherParticipant
        ? {
            id: otherParticipant.id,
            name: otherParticipant.name,
          }
        : undefined,
      lastMessageAt: conversation.lastMessageAt,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
      unreadCount,
      // true quando há bloqueio entre os dois: o histórico continua visível,
      // mas ninguém consegue enviar mensagens.
      isBlocked,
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

  public openConversation = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const creatorId = requireUuid(
      req.params.creatorId,
      "Identificador do criador inválido.",
    );

    const userId = this.getUserId(req);

    const { conversation, created } =
      await this.conversationService.openConversation(userId, creatorId);

    await conversation.reload({
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name"],
        },
        {
          model: User,
          as: "creator",
          attributes: ["id", "name"],
        },
      ],
    });

    return res.status(created ? 201 : 200).json({
      data: this.serializeConversation(conversation, userId),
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
        this.serializeConversation(
          conversation,
          userId,
          result.unreadCounts[conversation.id] ?? 0,
          result.blockedConversationIds.includes(conversation.id),
        ),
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
