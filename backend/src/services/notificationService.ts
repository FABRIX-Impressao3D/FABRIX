import { AppError } from "../errors/AppError";
import {
  Notification,
  NotificationEntityType,
  NotificationType,
} from "../models/Notification";
import { User } from "../models/User";
import { emitToUser } from "../realtime/socketServer";

interface CreateNotificationData {
  recipientId: string;
  actorId?: string | null;
  type: NotificationType;
  entityType: NotificationEntityType;
  entityId: string;
  data?: Record<string, unknown>;
}

export class NotificationService {
  // Notificação é efeito colateral: quando ela falha, a ação que a gerou
  // (seguir, comentar, enviar mensagem...) já foi gravada e não pode virar
  // erro 500 para o cliente. Por isso a falha é registrada em log e engolida.
  public async create(data: CreateNotificationData) {
    try {
      const notification = await Notification.create({
        recipientId: data.recipientId,
        actorId: data.actorId ?? null,
        type: data.type,
        entityType: data.entityType,
        entityId: data.entityId,
        data: data.data ?? {},
      });

      emitToUser(data.recipientId, "notification:created", {
        notificationId: notification.id,
        type: notification.type,
      });

      return notification;
    } catch (error) {
      console.error(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: "error",
          event: "notification_create_failed",
          recipientId: data.recipientId,
          type: data.type,
          error: error instanceof Error ? error.message : error,
        }),
      );

      return null;
    }
  }

  public async getNotifications(
    recipientId: string,
    unreadOnly: boolean,
    page = 1,
    limit = 20,
  ) {
    const offset = (page - 1) * limit;

    const { count, rows } = await Notification.findAndCountAll({
      where: {
        recipientId,
        ...(unreadOnly ? { readAt: null } : {}),
      },
      include: [
        {
          model: User,
          as: "actor",
          attributes: ["id", "name"],
          required: false,
        },
      ],
      order: [["createdAt", "DESC"]],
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

  public async getUnreadCount(recipientId: string) {
    return Notification.count({
      where: {
        recipientId,
        readAt: null,
      },
    });
  }

  public async markAsRead(notificationId: string, recipientId: string) {
    const notification = await Notification.findOne({
      where: {
        id: notificationId,
        recipientId,
      },
    });

    if (!notification) {
      throw new AppError("Notificação não encontrada.", 404);
    }

    if (!notification.readAt) {
      await notification.update({
        readAt: new Date(),
      });
    }

    return notification;
  }

  public async markAllAsRead(recipientId: string) {
    const [markedAsRead] = await Notification.update(
      {
        readAt: new Date(),
      },
      {
        where: {
          recipientId,
          readAt: null,
        },
      },
    );

    return markedAsRead;
  }
}
