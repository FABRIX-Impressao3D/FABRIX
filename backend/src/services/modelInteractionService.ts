import { col, fn, FindOptions } from "sequelize";
import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { DigitalModel } from "../models/DigitalModel";
import { ModelFavorite } from "../models/ModelFavorite";
import { ModelLike } from "../models/ModelLike";
import { ModelComment } from "../models/ModelComment";
import { Category } from "../models/Category";
import { User } from "../models/User";

export interface ModelSocialSummary {
  likesCount: number;
  favoritesCount: number;
  commentsCount: number;
  // Só preenchidos quando há usuário logado.
  likedByMe?: boolean;
  favoritedByMe?: boolean;
}

type CountRow = { digitalModelId: string; total: string };

const toCountMap = (rows: CountRow[]) =>
  new Map(rows.map((row) => [row.digitalModelId, Number(row.total)]));

export class ModelInteractionService {
  // Resumo social de vários modelos de uma vez (uma consulta por tipo, não
  // por modelo). Usado nas listagens do catálogo.
  public async getSocialSummaries(
    digitalModelIds: string[],
    userId?: string,
  ): Promise<Map<string, ModelSocialSummary>> {
    const summaries = new Map<string, ModelSocialSummary>();

    if (digitalModelIds.length === 0) {
      return summaries;
    }

    const countOptions: Pick<FindOptions, "attributes" | "group" | "raw"> = {
      attributes: ["digitalModelId", [fn("COUNT", col("*")), "total"]],
      group: ["digital_model_id"],
      raw: true,
    };

    const [likes, favorites, comments, myLikes, myFavorites] =
      await Promise.all([
        ModelLike.findAll({
          ...countOptions,
          where: { digitalModelId: digitalModelIds },
        }) as unknown as Promise<CountRow[]>,
        ModelFavorite.findAll({
          ...countOptions,
          where: { digitalModelId: digitalModelIds },
        }) as unknown as Promise<CountRow[]>,
        ModelComment.findAll({
          ...countOptions,
          where: { digitalModelId: digitalModelIds, status: "active" },
        }) as unknown as Promise<CountRow[]>,
        userId
          ? ModelLike.findAll({
              attributes: ["digitalModelId"],
              where: { userId, digitalModelId: digitalModelIds },
              raw: true,
            })
          : Promise.resolve([]),
        userId
          ? ModelFavorite.findAll({
              attributes: ["digitalModelId"],
              where: { userId, digitalModelId: digitalModelIds },
              raw: true,
            })
          : Promise.resolve([]),
      ]);

    const likesCount = toCountMap(likes);
    const favoritesCount = toCountMap(favorites);
    const commentsCount = toCountMap(comments);
    const liked = new Set(myLikes.map((row) => row.digitalModelId));
    const favorited = new Set(myFavorites.map((row) => row.digitalModelId));

    for (const id of digitalModelIds) {
      summaries.set(id, {
        likesCount: likesCount.get(id) ?? 0,
        favoritesCount: favoritesCount.get(id) ?? 0,
        commentsCount: commentsCount.get(id) ?? 0,
        ...(userId
          ? { likedByMe: liked.has(id), favoritedByMe: favorited.has(id) }
          : {}),
      });
    }

    return summaries;
  }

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
      // Do favoritado mais recentemente para o mais antigo (data da tabela de
      // favoritos, não a do modelo); empate pelos modelos mais novos.
      order: [
        [
          sequelize.literal(
            '(SELECT mf.created_at FROM model_favorites mf WHERE mf.digital_model_id = "DigitalModel"."id" AND mf.user_id = ' +
              sequelize.escape(userId) +
              ")",
          ),
          "DESC",
        ],
        ["createdAt", "DESC"],
      ],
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
