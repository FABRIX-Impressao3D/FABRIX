import { literal, Op, type WhereOptions } from "sequelize";
import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { ContentReport } from "../models/ContentReport";
import { DigitalModel } from "../models/DigitalModel";
import { ModelComment } from "../models/ModelComment";
import { Notification, NotificationType } from "../models/Notification";
import { Order } from "../models/Order";
import { PrintRequest } from "../models/PrintRequest";
import { SellerApplication } from "../models/SellerApplication";
import { User } from "../models/User";

export type AdminUserRole = "buyer" | "applicant" | "seller" | "admin";

type ListFilters = {
  q: string | null;
  role: AdminUserRole | null;
  page: number;
  limit: number;
};

const USER_ATTRIBUTES = [
  "id",
  "name",
  "email",
  "phone",
  "sellerAuthorized",
  "isAdmin",
  "blockedAt",
  "blockedReason",
  "createdAt",
];

// Subconsulta por usuário: a listagem não precisa carregar as solicitações.
const hasApplication = (status: "pending" | "approved") =>
  literal(
    `EXISTS (SELECT 1 FROM seller_applications sa WHERE sa.user_id = "User"."id" AND sa.status = '${status}')`,
  );

const APPLICATION_FLAGS: [ReturnType<typeof literal>, string][] = [
  [hasApplication("pending"), "hasPendingApplication"],
  [hasApplication("approved"), "hasApprovedApplication"],
];

// Notificações que registram decisões da moderação sobre o usuário.
const MODERATION_TYPES: NotificationType[] = [
  "seller_revoked",
  "seller_restored",
  "admin_granted",
  "admin_revoked",
  "model_approved",
  "model_rejected",
  "model_suspended",
  "model_restored",
  "comment_hidden",
];

// % e _ digitados na busca são texto, não curinga.
export const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

export class AdminUserService {
  public async list({ q, role, page, limit }: ListFilters) {
    const conditions: WhereOptions<User>[] = [];

    if (q) {
      const pattern = `%${escapeLike(q)}%`;
      conditions.push({
        [Op.or]: [
          { name: { [Op.iLike]: pattern } },
          { email: { [Op.iLike]: pattern } },
        ],
      });
    }

    if (role === "admin") conditions.push({ isAdmin: true });
    if (role === "seller") conditions.push({ sellerAuthorized: true });
    if (role === "buyer") {
      conditions.push({ isAdmin: false, sellerAuthorized: false });
    }
    if (role === "applicant") conditions.push(hasApplication("pending"));

    const { count, rows } = await User.findAndCountAll({
      where: { [Op.and]: conditions },
      attributes: [...USER_ATTRIBUTES, ...APPLICATION_FLAGS],
      order: [["createdAt", "DESC"]],
      limit,
      offset: (page - 1) * limit,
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

  public async getById(userId: string) {
    const user = await User.findByPk(userId, {
      attributes: [...USER_ATTRIBUTES, ...APPLICATION_FLAGS],
    });

    if (!user) {
      throw new AppError("Usuário não encontrado.", 404);
    }

    const escapedId = sequelize.escape(userId);
    const ownComments = literal(
      `(SELECT id FROM model_comments WHERE author_id = ${escapedId})`,
    );
    const ownModels = literal(
      `(SELECT id FROM digital_models WHERE seller_id = ${escapedId})`,
    );

    const [
      application,
      recentModels,
      modelsByStatus,
      paidOrders,
      printRequests,
      reportsMade,
      reportsReceived,
      hiddenComments,
      history,
    ] = await Promise.all([
      SellerApplication.findOne({
        where: { userId },
        attributes: ["id", "storeName", "status", "createdAt"],
        order: [["createdAt", "DESC"]],
      }),
      DigitalModel.findAll({
        where: { sellerId: userId },
        attributes: ["id", "title", "status", "createdAt"],
        order: [["createdAt", "DESC"]],
        limit: 5,
      }),
      DigitalModel.count({ where: { sellerId: userId }, group: ["status"] }),
      Order.count({ where: { buyerId: userId, status: "paid" } }),
      PrintRequest.count({ where: { userId } }),
      ContentReport.count({ where: { reporterId: userId } }),
      // Denúncias contra o conteúdo do usuário (comentários e modelos).
      ContentReport.count({
        where: {
          [Op.or]: [
            { targetType: "comment", targetId: { [Op.in]: ownComments } },
            { targetType: "model", targetId: { [Op.in]: ownModels } },
          ],
        },
      }),
      ModelComment.count({ where: { authorId: userId, status: "hidden" } }),
      Notification.findAll({
        where: { recipientId: userId, type: MODERATION_TYPES },
        include: [{ model: User, as: "actor", attributes: ["id", "name"] }],
        order: [["createdAt", "DESC"]],
        limit: 20,
      }),
    ]);

    return {
      user,
      application,
      recentModels,
      modelCounts: Object.fromEntries(
        modelsByStatus.map((row) => [String(row.status), row.count]),
      ),
      activity: {
        paidOrders,
        printRequests,
        reportsMade,
        reportsReceived,
        hiddenComments,
      },
      history,
    };
  }
}
