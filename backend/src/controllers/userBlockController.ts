import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { User } from "../models/User";
import { UserBlock } from "../models/UserBlock";
import { UserBlockService } from "../services/userBlockService";
import { requireUuid } from "../validation/input";

export class UserBlockController {
  private readonly userBlockService = new UserBlockService();

  private getUserId(req: AuthenticatedRequest) {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    return req.userId;
  }

  private getBlockedUserId(req: AuthenticatedRequest) {
    return requireUuid(req.params.id, "Identificador do usuário inválido.");
  }

  public block = async (req: AuthenticatedRequest, res: Response) => {
    await this.userBlockService.block(
      this.getUserId(req),
      this.getBlockedUserId(req),
    );

    return res.status(200).json({
      data: { blocked: true },
    });
  };

  public unblock = async (req: AuthenticatedRequest, res: Response) => {
    await this.userBlockService.unblock(
      this.getUserId(req),
      this.getBlockedUserId(req),
    );

    return res.status(200).json({
      data: { blocked: false },
    });
  };

  public getBlockedUsers = async (req: AuthenticatedRequest, res: Response) => {
    const page = Number(req.query.page);
    const limit = Number(req.query.limit);

    const result = await this.userBlockService.getBlockedUsers(
      this.getUserId(req),
      Number.isInteger(page) && page >= 1 ? page : 1,
      Number.isInteger(limit) && limit >= 1 && limit <= 100 ? limit : 20,
    );

    return res.status(200).json({
      data: result.items.map((block) => {
        const blockedUser = block.get("blockedUser") as User;

        return {
          id: blockedUser.id,
          name: blockedUser.name,
          blockedAt: block.createdAt,
        };
      }),
      pagination: result.pagination,
    });
  };
}
