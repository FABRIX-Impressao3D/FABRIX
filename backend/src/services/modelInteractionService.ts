import { AppError } from "../errors/AppError";
import { DigitalModel } from "../models/DigitalModel";
import { ModelFavorite } from "../models/ModelFavorite";
import { ModelLike } from "../models/ModelLike";
import { Category } from "../models/Category";
import { User } from "../models/User";

export class ModelInteractionService {
  private async ensurePublishedModel(digitalModelId: string) {
    const model = await DigitalModel.findOne({
      where: {
        id: digitalModelId,
        status: "published",
      },
    });

    if (!model) {
      throw new AppError("Modelo digital não encontrado.", 404);
    }
  }

  public async getPublicState(digitalModelId: string) {
    await this.ensurePublishedModel(digitalModelId);

    const likesCount = await ModelLike.count({
      where: { digitalModelId },
    });

    return { likesCount };
  }

  public async getUserState(userId: string, digitalModelId: string) {
    await this.ensurePublishedModel(digitalModelId);

    const [likesCount, like, favorite] = await Promise.all([
      ModelLike.count({ where: { digitalModelId } }),
      ModelLike.findOne({ where: { userId, digitalModelId } }),
      ModelFavorite.findOne({ where: { userId, digitalModelId } }),
    ]);

    return {
      likesCount,
      liked: Boolean(like),
      favorited: Boolean(favorite),
    };
  }

  public async like(userId: string, digitalModelId: string) {
    await this.ensurePublishedModel(digitalModelId);

    await ModelLike.findOrCreate({
      where: { userId, digitalModelId },
      defaults: { userId, digitalModelId },
    });

    return this.getUserState(userId, digitalModelId);
  }

  public async unlike(userId: string, digitalModelId: string) {
    await this.ensurePublishedModel(digitalModelId);

    await ModelLike.destroy({
      where: { userId, digitalModelId },
    });

    return this.getUserState(userId, digitalModelId);
  }

  public async favorite(userId: string, digitalModelId: string) {
    await this.ensurePublishedModel(digitalModelId);

    await ModelFavorite.findOrCreate({
      where: { userId, digitalModelId },
      defaults: { userId, digitalModelId },
    });

    return this.getUserState(userId, digitalModelId);
  }

  public async unfavorite(userId: string, digitalModelId: string) {
    await this.ensurePublishedModel(digitalModelId);

    await ModelFavorite.destroy({
      where: { userId, digitalModelId },
    });

    return this.getUserState(userId, digitalModelId);
  }

  public async getFavorites(userId: string, page = 1, limit = 20) {
    const offset = (page - 1) * limit;

    const { count, rows } = await DigitalModel.findAndCountAll({
      where: {
        status: "published",
      },
      include: [
        {
          model: User,
          as: "favoritedBy",
          attributes: [],
          where: { id: userId },
          through: { attributes: [] },
          required: true,
        },
        {
          model: Category,
          as: "categories",
          attributes: ["id", "name", "slug"],
          through: { attributes: [] },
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
}
