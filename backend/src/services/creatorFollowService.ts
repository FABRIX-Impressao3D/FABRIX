import { QueryTypes } from "sequelize";
import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { CreatorFollow } from "../models/CreatorFollow";
import { SellerApplication } from "../models/SellerApplication";
import { User } from "../models/User";
import { CreatorService } from "./creatorService";
import { NotificationService } from "./notificationService";
import { UserBlockService } from "./userBlockService";

export type ConnectionDirection = "followers" | "following";

// Lado de creator_follows que é "o criador do perfil" e lado que é "a pessoa
// listada". Valores fixos: nunca vêm da requisição.
const CONNECTION_COLUMNS: Record<
  ConnectionDirection,
  { self: string; other: string }
> = {
  followers: { self: "creator_id", other: "follower_id" },
  following: { self: "follower_id", other: "creator_id" },
};

type ConnectionRow = {
  id: string;
  name: string;
  storeName: string | null;
  isCreator: boolean;
  followersCount: number;
  followedByMe: boolean;
  followedAt: Date;
};

// % e _ digitados na busca são texto, não curinga.
const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

export class CreatorFollowService {
  private readonly creatorService = new CreatorService();
  private readonly userBlockService = new UserBlockService();
  private readonly notificationService = new NotificationService();

  private async ensureCreator(creatorId: string) {
    await this.creatorService.getPublicProfile(creatorId);
  }

  public async getState(followerId: string, creatorId: string) {
    await this.ensureCreator(creatorId);

    const [followersCount, follow] = await Promise.all([
      CreatorFollow.count({ where: { creatorId } }),
      CreatorFollow.findOne({ where: { followerId, creatorId } }),
    ]);

    return {
      followersCount,
      following: Boolean(follow),
    };
  }

  public async follow(followerId: string, creatorId: string) {
    if (followerId === creatorId) {
      throw new AppError("Você não pode seguir a si mesmo.", 400);
    }

    await this.ensureCreator(creatorId);

    const areBlocked = await this.userBlockService.areBlockedBetween(
      followerId,
      creatorId,
    );

    if (areBlocked) {
      throw new AppError("Não é possível seguir este criador no momento.", 403);
    }

    const [, created] = await CreatorFollow.findOrCreate({
      where: { followerId, creatorId },
      defaults: { followerId, creatorId },
    });

    if (created) {
      await this.notificationService.create({
        recipientId: creatorId,
        actorId: followerId,
        type: "new_follower",
        entityType: "creator",
        entityId: creatorId,
      });
    }

    return this.getState(followerId, creatorId);
  }

  public async unfollow(followerId: string, creatorId: string) {
    await this.ensureCreator(creatorId);

    await CreatorFollow.destroy({
      where: { followerId, creatorId },
    });

    return this.getState(followerId, creatorId);
  }

  public async getFollowing(userId: string, page = 1, limit = 20) {
    const offset = (page - 1) * limit;

    const { count, rows } = await User.findAndCountAll({
      where: {
        sellerAuthorized: true,
      },
      include: [
        {
          model: User,
          as: "creatorFollowers",
          attributes: [],
          through: { attributes: [] },
          where: { id: userId },
          required: true,
        },
        {
          model: SellerApplication,
          as: "sellerApplications",
          attributes: ["storeName", "bio", "portfolioUrl", "reviewedAt"],
          where: { status: "approved" },
          required: true,
        },
      ],
      order: [["name", "ASC"]],
      limit,
      offset,
      distinct: true,
      subQuery: false,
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

  // Seguidores ou seguidos de um criador, com o estado de "seguir" de quem vê.
  // Só nome e loja: e-mail e outros dados nunca saem desta lista.
  public async listConnections(
    creatorId: string,
    direction: ConnectionDirection,
    options: {
      search: string | null;
      viewerId: string | null;
      page: number;
      limit: number;
    },
  ) {
    await this.ensureCreator(creatorId);

    const { self, other } = CONNECTION_COLUMNS[direction];
    const replacements = {
      creatorId,
      viewerId: options.viewerId,
      search: options.search,
      pattern: options.search ? `%${escapeLike(options.search)}%` : null,
      limit: options.limit,
      offset: (options.page - 1) * options.limit,
    };

    const from = `
      FROM creator_follows cf
      JOIN users u ON u.id = cf.${other}
      LEFT JOIN LATERAL (
        SELECT id, store_name
          FROM seller_applications
         WHERE user_id = u.id AND status = 'approved'
         ORDER BY reviewed_at DESC NULLS LAST
         LIMIT 1
      ) sa ON true
      WHERE cf.${self} = :creatorId
        AND (:search::text IS NULL
             OR u.name ILIKE :pattern
             OR sa.store_name ILIKE :pattern)`;

    const [rows, [{ total }]] = await Promise.all([
      sequelize.query<ConnectionRow>(
        `SELECT u.id,
                u.name,
                sa.store_name AS "storeName",
                (u.seller_authorized AND sa.id IS NOT NULL) AS "isCreator",
                (SELECT COUNT(*)::int FROM creator_follows f
                  WHERE f.creator_id = u.id) AS "followersCount",
                EXISTS (SELECT 1 FROM creator_follows f
                         WHERE f.follower_id = :viewerId
                           AND f.creator_id = u.id) AS "followedByMe",
                cf.created_at AS "followedAt"
         ${from}
         ORDER BY cf.created_at DESC, u.id
         LIMIT :limit OFFSET :offset`,
        { replacements, type: QueryTypes.SELECT },
      ),
      sequelize.query<{ total: number }>(
        `SELECT COUNT(*)::int AS total ${from}`,
        { replacements, type: QueryTypes.SELECT },
      ),
    ]);

    return {
      items: rows,
      pagination: {
        page: options.page,
        limit: options.limit,
        totalItems: total,
        totalPages: Math.ceil(total / options.limit),
      },
    };
  }
}
