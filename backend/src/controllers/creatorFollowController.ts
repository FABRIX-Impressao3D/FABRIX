import { Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { SellerApplication } from "../models/SellerApplication";
import { ConnectionDirection, CreatorFollowService } from "../services/creatorFollowService";
import { requireUuid } from "../validation/input";

export class CreatorFollowController {
  private readonly creatorFollowService = new CreatorFollowService();

  private getUserId(req: AuthenticatedRequest) {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    return req.userId;
  }

  private getCreatorId(req: Request) {
    return requireUuid(req.params.id, "Identificador do criador inválido.");
  }

  private listConnections =
    (direction: ConnectionDirection) =>
    async (req: AuthenticatedRequest, res: Response) => {
      const page = Number(req.query.page);
      const limit = Number(req.query.limit);
      const search =
        typeof req.query.search === "string" && req.query.search.trim()
          ? req.query.search.trim().slice(0, 100)
          : null;

      const result = await this.creatorFollowService.listConnections(
        this.getCreatorId(req),
        direction,
        {
          search,
          viewerId: req.userId ?? null,
          page: Number.isInteger(page) && page >= 1 ? page : 1,
          limit:
            Number.isInteger(limit) && limit >= 1 && limit <= 50 ? limit : 20,
        },
      );

      return res.status(200).json({
        data: result.items,
        pagination: result.pagination,
      });
    };

  public getFollowers = this.listConnections("followers");

  public getCreatorFollowing = this.listConnections("following");

  public getState = async (req: AuthenticatedRequest, res: Response) => {
    const data = await this.creatorFollowService.getState(
      this.getUserId(req),
      this.getCreatorId(req),
    );

    return res.status(200).json({ data });
  };

  public follow = async (req: AuthenticatedRequest, res: Response) => {
    const data = await this.creatorFollowService.follow(
      this.getUserId(req),
      this.getCreatorId(req),
    );

    return res.status(200).json({ data });
  };

  public unfollow = async (req: AuthenticatedRequest, res: Response) => {
    const data = await this.creatorFollowService.unfollow(
      this.getUserId(req),
      this.getCreatorId(req),
    );

    return res.status(200).json({ data });
  };

  public getFollowing = async (req: AuthenticatedRequest, res: Response) => {
    const page = Number(req.query.page);
    const limit = Number(req.query.limit);

    const result = await this.creatorFollowService.getFollowing(
      this.getUserId(req),
      Number.isInteger(page) && page >= 1 ? page : 1,
      Number.isInteger(limit) && limit >= 1 && limit <= 100 ? limit : 20,
    );

    return res.status(200).json({
      data: result.items.map((creator) => {
        const applications = creator.get(
          "sellerApplications",
        ) as SellerApplication[];

        const application = applications[0];

        return {
          id: creator.id,
          name: creator.name,
          storeName: application.storeName,
          bio: application.bio,
          portfolioUrl: application.portfolioUrl,
          joinedAt: application.reviewedAt,
        };
      }),
      pagination: result.pagination,
    });
  };
}
