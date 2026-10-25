import { Op } from "sequelize";
import { AppError } from "../errors/AppError";
import { CreatorFollow } from "../models/CreatorFollow";
import { User } from "../models/User";
import { UserBlock } from "../models/UserBlock";
import { applyBlockToSockets } from "../realtime/socketServer";

export class UserBlockService {
  private async ensureUserExists(userId: string) {
    const user = await User.findByPk(userId);

    if (!user) {
      throw new AppError("Usuário não encontrado.", 404);
    }

    return user;
  }

  public async block(blockerId: string, blockedId: string) {
    if (blockerId === blockedId) {
      throw new AppError("Você não pode bloquear a si mesmo.", 400);
    }

    await this.ensureUserExists(blockedId);

    await UserBlock.findOrCreate({
      where: { blockerId, blockedId },
      defaults: { blockerId, blockedId },
    });

    await CreatorFollow.destroy({
      where: {
        [Op.or]: [
          { followerId: blockerId, creatorId: blockedId },
          { followerId: blockedId, creatorId: blockerId },
        ],
      },
    });

    // Tempo real é efeito colateral: falhar aqui não desfaz o bloqueio.
    try {
      await applyBlockToSockets(blockerId, blockedId);
    } catch {
      // as conexões abertas recebem o bloqueio ao reabrir a conversa
    }
  }

  public async unblock(blockerId: string, blockedId: string) {
    await UserBlock.destroy({
      where: { blockerId, blockedId },
    });
  }

  public async getBlockedUsers(userId: string, page = 1, limit = 20) {
    const offset = (page - 1) * limit;

    const { count, rows } = await UserBlock.findAndCountAll({
      where: { blockerId: userId },
      include: [
        {
          model: User,
          as: "blockedUser",
          attributes: ["id", "name"],
          required: true,
        },
      ],
      order: [["createdAt", "DESC"]],
      limit,
      offset,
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

  // Ids de todos os usuários com quem existe bloqueio em qualquer direção
  // (quem eu bloqueei e quem me bloqueou).
  public async getBlockedRelatedUserIds(userId: string): Promise<Set<string>> {
    const blocks = await UserBlock.findAll({
      where: {
        [Op.or]: [{ blockerId: userId }, { blockedId: userId }],
      },
      attributes: ["blockerId", "blockedId"],
    });

    return new Set(
      blocks.map((block) =>
        block.blockerId === userId ? block.blockedId : block.blockerId,
      ),
    );
  }

  public async areBlockedBetween(userIdA: string, userIdB: string) {
    const block = await UserBlock.findOne({
      where: {
        [Op.or]: [
          { blockerId: userIdA, blockedId: userIdB },
          { blockerId: userIdB, blockedId: userIdA },
        ],
      },
    });

    return Boolean(block);
  }
}
