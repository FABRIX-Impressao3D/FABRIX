import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { Notification } from "../models/Notification";
import { User } from "../models/User";
import {
  NOTIFICATION_CATEGORIES,
  NotificationCategory,
  NotificationService,
} from "../services/notificationService";
import { requireEnumValue, requireUuid } from "../validation/input";

export class NotificationController {
  private readonly notificationService = new NotificationService();

  private getUserId(req: AuthenticatedRequest) {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    return req.userId;
  }

  private serialize(notification: Notification) {
    const actor = notification.get("actor") as User | undefined;

    return {
      id: notification.id,
      type: notification.type,
      entityType: notification.entityType,
      entityId: notification.entityId,
      data: notification.data,
      actor: actor
        ? {
            id: actor.id,
            name: actor.name,
          }
        : null,
      readAt: notification.readAt,
      createdAt: notification.createdAt,
    };
  }

  public getNotifications = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const page = Number(req.query.page);
    const limit = Number(req.query.limit);
    const unreadOnlyValue = req.query.unreadOnly;

    if (
      unreadOnlyValue !== undefined &&
      unreadOnlyValue !== "true" &&
      unreadOnlyValue !== "false"
    ) {
      throw new AppError(
        'O parâmetro unreadOnly deve ser "true" ou "false".',
        400,
      );
    }

    const category =
      req.query.category === undefined
        ? null
        : (requireEnumValue(
            req.query.category,
            Object.keys(NOTIFICATION_CATEGORIES) as NotificationCategory[],
            "Categoria de notificação inválida.",
          ) as NotificationCategory);

    const result = await this.notificationService.getNotifications(
      this.getUserId(req),
      { unreadOnly: unreadOnlyValue === "true", category },
      Number.isInteger(page) && page >= 1 ? page : 1,
      Number.isInteger(limit) && limit >= 1 && limit <= 100 ? limit : 20,
    );

    return res.status(200).json({
      data: result.items.map((notification) => this.serialize(notification)),
      pagination: result.pagination,
    });
  };

  public getUnreadCount = async (req: AuthenticatedRequest, res: Response) => {
    const unreadCount = await this.notificationService.getUnreadCount(
      this.getUserId(req),
    );

    return res.status(200).json({
      data: { unreadCount },
    });
  };

  public markAsRead = async (req: AuthenticatedRequest, res: Response) => {
    const notificationId = requireUuid(
      req.params.id,
      "Identificador da notificação inválido.",
    );

    const notification = await this.notificationService.markAsRead(
      notificationId,
      this.getUserId(req),
    );

    return res.status(200).json({
      data: this.serialize(notification),
    });
  };

  public markAllAsRead = async (req: AuthenticatedRequest, res: Response) => {
    const markedAsRead = await this.notificationService.markAllAsRead(
      this.getUserId(req),
    );

    return res.status(200).json({
      data: { markedAsRead },
    });
  };
}
