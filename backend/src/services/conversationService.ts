import { Op, QueryTypes } from "sequelize";
import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { Conversation } from "../models/Conversation";
import { ConversationMessage } from "../models/ConversationMessage";
import { DigitalModel } from "../models/DigitalModel";
import { SellerApplication } from "../models/SellerApplication";
import { User } from "../models/User";
import { UserBlock } from "../models/UserBlock";
import { CreatorService } from "./creatorService";
import { UserBlockService } from "./userBlockService";
import { emitToUser } from "../realtime/socketServer";
import { NotificationService } from "./notificationService";

export type LastMessage = {
  body: string;
  senderId: string;
  createdAt: Date;
};

const PARTICIPANT_INCLUDES = [
  {
    model: User,
    as: "user",
    attributes: ["id", "name"],
    required: true,
  },
  {
    model: User,
    as: "creator",
    attributes: ["id", "name"],
    required: true,
  },
  {
    model: DigitalModel,
    as: "digitalModel",
    attributes: ["id", "title", "thumbnailUrl", "priceCents", "status"],
    required: false,
  },
];

export class ConversationService {
  private readonly creatorService = new CreatorService();
  private readonly userBlockService = new UserBlockService();
  private readonly notificationService = new NotificationService();

  private async getConversationForParticipant(
    conversationId: string,
    userId: string,
  ) {
    const conversation = await Conversation.findOne({
      where: {
        id: conversationId,
        [Op.or]: [{ userId }, { creatorId: userId }],
      },
    });

    if (!conversation) {
      throw new AppError("Conversa não encontrada.", 404);
    }

    return conversation;
  }

  public getOtherParticipantId(conversation: Conversation, userId: string) {
    return conversation.userId === userId
      ? conversation.creatorId
      : conversation.userId;
  }

  // Participante da conversa (para o Socket.IO): devolve o outro lado, ou
  // null se a conversa não existe ou não é desta pessoa.
  public async findOtherParticipant(conversationId: string, userId: string) {
    const conversation = await Conversation.findOne({
      where: {
        id: conversationId,
        [Op.or]: [{ userId }, { creatorId: userId }],
      },
      attributes: ["id", "userId", "creatorId"],
    });

    return conversation
      ? this.getOtherParticipantId(conversation, userId)
      : null;
  }

  // Nome da loja de cada criador (solicitação aprovada mais recente).
  private async getStoreNames(userIds: string[]) {
    const storeNames = new Map<string, string>();

    if (userIds.length === 0) {
      return storeNames;
    }

    const applications = await SellerApplication.findAll({
      where: { userId: [...new Set(userIds)], status: "approved" },
      attributes: ["userId", "storeName", "reviewedAt"],
      order: [["reviewedAt", "DESC"]],
    });

    for (const application of applications) {
      if (!storeNames.has(application.userId) && application.storeName) {
        storeNames.set(application.userId, application.storeName);
      }
    }

    return storeNames;
  }

  // Última mensagem visível de cada conversa, numa consulta só.
  private async getLastMessages(conversationIds: string[]) {
    const lastMessages = new Map<string, LastMessage>();

    if (conversationIds.length === 0) {
      return lastMessages;
    }

    const rows = await sequelize.query<LastMessage & { conversationId: string }>(
      `SELECT DISTINCT ON (conversation_id)
              conversation_id AS "conversationId",
              body,
              sender_id AS "senderId",
              created_at AS "createdAt"
         FROM conversation_messages
        WHERE conversation_id IN (:ids) AND deleted_at IS NULL
        ORDER BY conversation_id, created_at DESC`,
      { replacements: { ids: conversationIds }, type: QueryTypes.SELECT },
    );

    for (const row of rows) {
      lastMessages.set(row.conversationId, {
        body: row.body,
        senderId: row.senderId,
        createdAt: row.createdAt,
      });
    }

    return lastMessages;
  }

  public async openConversation(
    userId: string,
    creatorId: string,
    digitalModelId: string | null,
  ) {
    if (userId === creatorId) {
      throw new AppError(
        "Você não pode iniciar uma conversa consigo mesmo.",
        400,
      );
    }

    await this.creatorService.getPublicProfile(creatorId);

    const areBlocked = await this.userBlockService.areBlockedBetween(
      userId,
      creatorId,
    );

    if (areBlocked) {
      throw new AppError(
        "Não é possível iniciar uma conversa com este criador.",
        403,
      );
    }

    if (digitalModelId) {
      const model = await DigitalModel.findOne({
        where: { id: digitalModelId, sellerId: creatorId, status: "published" },
        attributes: ["id"],
      });

      if (!model) {
        throw new AppError("Este modelo não pertence a este criador.", 400);
      }
    }

    const [conversation, created] = await Conversation.findOrCreate({
      where: { userId, creatorId },
      defaults: { userId, creatorId, digitalModelId },
    });

    // A conversa é uma só por par: o modelo vira o contexto mais recente.
    if (
      !created &&
      digitalModelId &&
      conversation.digitalModelId !== digitalModelId
    ) {
      await conversation.update({ digitalModelId });
    }

    return { conversation, created };
  }

  public async getConversations(userId: string, page = 1, limit = 20) {
    const offset = (page - 1) * limit;

    const { count, rows } = await Conversation.findAndCountAll({
      where: {
        [Op.or]: [{ userId }, { creatorId: userId }],
      },
      include: PARTICIPANT_INCLUDES,
      order: [
        // Conversas sem mensagem ficam no fim (no Postgres, NULL vem primeiro
        // em ordem decrescente).
        sequelize.literal('"Conversation"."last_message_at" DESC NULLS LAST'),
        ["createdAt", "DESC"],
      ],
      limit,
      offset,
      distinct: true,
    });

    // Conversas com bloqueio continuam legíveis (o histórico é dos dois),
    // mas o cliente precisa saber para desabilitar o envio.
    const relatedBlockedIds =
      await this.userBlockService.getBlockedRelatedUserIds(userId);

    const blockedConversationIds = rows
      .filter((conversation) =>
        relatedBlockedIds.has(this.getOtherParticipantId(conversation, userId)),
      )
      .map((conversation) => conversation.id);

    const conversationIds = rows.map((conversation) => conversation.id);

    const unreadCounts: Record<string, number> = {};

    if (conversationIds.length > 0) {
      const unreadRows = (await ConversationMessage.findAll({
        attributes: [
          "conversationId",
          [sequelize.fn("COUNT", sequelize.col("id")), "unreadCount"],
        ],
        where: {
          conversationId: conversationIds,
          senderId: { [Op.ne]: userId },
          readAt: null,
          deletedAt: null,
        },
        group: ["conversation_id"],
        raw: true,
      })) as unknown as Array<{
        conversationId: string;
        unreadCount: string;
      }>;

      for (const unreadRow of unreadRows) {
        unreadCounts[unreadRow.conversationId] = Number(unreadRow.unreadCount);
      }
    }

    const [lastMessages, storeNames] = await Promise.all([
      this.getLastMessages(conversationIds),
      this.getStoreNames(rows.map((conversation) => conversation.creatorId)),
    ]);

    return {
      items: rows,
      unreadCounts,
      blockedConversationIds,
      lastMessages,
      storeNames,
      pagination: {
        page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  // Detalhe para o painel "Sobre a conversa".
  public async getConversation(conversationId: string, userId: string) {
    const conversation = await Conversation.findOne({
      where: {
        id: conversationId,
        [Op.or]: [{ userId }, { creatorId: userId }],
      },
      include: PARTICIPANT_INCLUDES,
    });

    if (!conversation) {
      throw new AppError("Conversa não encontrada.", 404);
    }

    const otherId = this.getOtherParticipantId(conversation, userId);

    const [messagesCount, unreadCount, blocks, storeNames, lastMessages] =
      await Promise.all([
        ConversationMessage.count({
          where: { conversationId, deletedAt: null },
        }),
        ConversationMessage.count({
          where: {
            conversationId,
            senderId: { [Op.ne]: userId },
            readAt: null,
            deletedAt: null,
          },
        }),
        UserBlock.findAll({
          where: {
            [Op.or]: [
              { blockerId: userId, blockedId: otherId },
              { blockerId: otherId, blockedId: userId },
            ],
          },
          attributes: ["blockerId"],
        }),
        this.getStoreNames([conversation.creatorId]),
        this.getLastMessages([conversation.id]),
      ]);

    // "Comprado" só faz sentido do lado de quem compra (o userId da conversa).
    let purchased = false;

    if (conversation.digitalModelId) {
      const [row] = await sequelize.query<{ purchased: boolean }>(
        `SELECT EXISTS (
           SELECT 1 FROM order_items oi
             JOIN orders o ON o.id = oi.order_id
            WHERE o.buyer_id = :buyerId
              AND oi.digital_model_id = :modelId
              AND o.status = 'paid'
         ) AS purchased`,
        {
          replacements: {
            buyerId: conversation.userId,
            modelId: conversation.digitalModelId,
          },
          type: QueryTypes.SELECT,
        },
      );
      purchased = Boolean(row?.purchased);
    }

    return {
      conversation,
      messagesCount,
      unreadCount,
      isBlocked: blocks.length > 0,
      blockedByMe: blocks.some((block) => block.blockerId === userId),
      storeNames,
      lastMessage: lastMessages.get(conversation.id) ?? null,
      purchased,
    };
  }

  // Página 1 = mensagens mais recentes; páginas seguintes vão para o passado.
  // Dentro da página, a ordem é cronológica (a mais antiga primeiro).
  public async getMessages(
    conversationId: string,
    userId: string,
    page = 1,
    limit = 50,
  ) {
    await this.getConversationForParticipant(conversationId, userId);

    const offset = (page - 1) * limit;

    const { count, rows } = await ConversationMessage.findAndCountAll({
      where: {
        conversationId,
        deletedAt: null,
      },
      include: [
        {
          model: User,
          as: "sender",
          attributes: ["id", "name"],
          required: true,
        },
      ],
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
      limit,
      offset,
      distinct: true,
    });

    return {
      items: rows.reverse(),
      pagination: {
        page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  public async sendMessage(
    conversationId: string,
    senderId: string,
    body: string,
  ) {
    const conversation = await this.getConversationForParticipant(
      conversationId,
      senderId,
    );

    const otherParticipantId = this.getOtherParticipantId(
      conversation,
      senderId,
    );

    const areBlocked = await this.userBlockService.areBlockedBetween(
      senderId,
      otherParticipantId,
    );

    if (areBlocked) {
      throw new AppError(
        "Não é possível enviar mensagens nesta conversa.",
        403,
      );
    }

    const message = await sequelize.transaction(async (transaction) => {
      const createdMessage = await ConversationMessage.create(
        {
          conversationId,
          senderId,
          body,
        },
        { transaction },
      );

      await conversation.update(
        { lastMessageAt: createdMessage.createdAt },
        { transaction },
      );

      await createdMessage.reload({
        include: [
          {
            model: User,
            as: "sender",
            attributes: ["id", "name"],
          },
        ],
        transaction,
      });

      return createdMessage;
    });

    const sender = message.get("sender") as User | undefined;

    const payload = {
      conversationId,
      message: {
        id: message.id,
        conversationId,
        body: message.body,
        sender: {
          id: senderId,
          name: sender?.name,
        },
        readAt: null,
        createdAt: message.createdAt,
      },
    };

    await this.notificationService.create({
      recipientId: otherParticipantId,
      actorId: senderId,
      type: "new_message",
      entityType: "conversation_message",
      entityId: message.id,
      data: {
        conversationId,
      },
    });

    emitToUser(senderId, "conversation:message-created", payload);
    emitToUser(otherParticipantId, "conversation:message-created", payload);

    return message;
  }

  public async deleteMessage(
    conversationId: string,
    messageId: string,
    requesterId: string,
  ) {
    const conversation = await this.getConversationForParticipant(
      conversationId,
      requesterId,
    );

    const message = await ConversationMessage.findOne({
      where: {
        id: messageId,
        conversationId,
      },
    });

    if (!message) {
      throw new AppError("Mensagem não encontrada.", 404);
    }

    if (message.senderId !== requesterId) {
      throw new AppError("Você não pode excluir esta mensagem.", 403);
    }

    if (!message.deletedAt) {
      await message.update({
        deletedAt: new Date(),
      });
    }

    const otherParticipantId = this.getOtherParticipantId(
      conversation,
      requesterId,
    );

    const payload = {
      conversationId,
      messageId: message.id,
      deletedAt: message.deletedAt,
    };

    emitToUser(requesterId, "conversation:message-deleted", payload);
    emitToUser(otherParticipantId, "conversation:message-deleted", payload);

    return message;
  }

  public async markMessagesAsRead(conversationId: string, userId: string) {
    const conversation = await this.getConversationForParticipant(
      conversationId,
      userId,
    );

    const readAt = new Date();

    const [updatedMessages] = await ConversationMessage.update(
      { readAt },
      {
        where: {
          conversationId,
          senderId: { [Op.ne]: userId },
          readAt: null,
          deletedAt: null,
        },
      },
    );

    // Abrir a conversa também dá baixa nas notificações "nova mensagem" dela.
    await sequelize.query(
      `UPDATE notifications
          SET read_at = :readAt
        WHERE recipient_id = :userId
          AND type = 'new_message'
          AND read_at IS NULL
          AND data->>'conversationId' = :conversationId`,
      { replacements: { readAt, userId, conversationId } },
    );

    if (updatedMessages > 0) {
      const otherParticipantId = this.getOtherParticipantId(
        conversation,
        userId,
      );

      emitToUser(otherParticipantId, "conversation:messages-read", {
        conversationId,
        readByUserId: userId,
        readAt,
      });
    }

    return updatedMessages;
  }
}
