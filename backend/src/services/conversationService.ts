import { Op } from "sequelize";
import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { Conversation } from "../models/Conversation";
import { ConversationMessage } from "../models/ConversationMessage";
import { User } from "../models/User";
import { CreatorService } from "./creatorService";
import { UserBlockService } from "./userBlockService";
import { emitToUser } from "../realtime/socketServer";
import { NotificationService } from "./notificationService";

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

  private getOtherParticipantId(conversation: Conversation, userId: string) {
    return conversation.userId === userId
      ? conversation.creatorId
      : conversation.userId;
  }

  public async openConversation(userId: string, creatorId: string) {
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

    const [conversation, created] = await Conversation.findOrCreate({
      where: { userId, creatorId },
      defaults: { userId, creatorId },
    });

    return { conversation, created };
  }

  public async getConversations(userId: string, page = 1, limit = 20) {
    const offset = (page - 1) * limit;

    const { count, rows } = await Conversation.findAndCountAll({
      where: {
        [Op.or]: [{ userId }, { creatorId: userId }],
      },
      include: [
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
      ],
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

    return {
      items: rows,
      unreadCounts,
      blockedConversationIds,
      pagination: {
        page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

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
      order: [["createdAt", "ASC"]],
      limit,
      offset,
      distinct: true,
    });

    return {
      items: rows,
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
        body: message.body,
        sender: {
          id: senderId,
          name: sender?.name,
        },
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
