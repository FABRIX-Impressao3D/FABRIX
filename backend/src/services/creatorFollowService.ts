import { AppError } from "../errors/AppError";
import { CreatorFollow } from "../models/CreatorFollow";
import { SellerApplication } from "../models/SellerApplication";
import { User } from "../models/User";
import { CreatorService } from "./creatorService";
import { NotificationService } from "./notificationService";
import { UserBlockService } from "./userBlockService";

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
      throw new AppError(
        "Não é possível seguir este criador no momento.",
        403,
      );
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
}