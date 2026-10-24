import { DigitalModelService } from "../services/digitalModelService";
import { serializePublicDigitalModel } from "../serializers/digitalModelSerializer";
import { Request, Response } from "express";
import { CreatorService } from "../services/creatorService";
import { requireUuid } from "../validation/input";
import { ModelInteractionService } from "../services/modelInteractionService";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";

export class CreatorController {
  private readonly creatorService = new CreatorService();
  private readonly digitalModelService = new DigitalModelService();
  private readonly modelInteractionService = new ModelInteractionService();

  public getById = async (req: Request, res: Response) => {
    const creatorId = requireUuid(
      req.params.id,
      "Identificador do criador inválido.",
    );

    const creator = await this.creatorService.getPublicProfile(creatorId);

    return res.status(200).json({
      data: creator,
    });
  };

  public getModels = async (req: AuthenticatedRequest, res: Response) => {
    const creatorId = requireUuid(
      req.params.id,
      "Identificador do criador inválido.",
    );

    await this.creatorService.getPublicProfile(creatorId);

    const page = Number(req.query.page);
    const limit = Number(req.query.limit);

    const result = await this.digitalModelService.getPublished({
      sellerId: creatorId,
      page: Number.isInteger(page) && page >= 1 ? page : 1,
      limit: Number.isInteger(limit) && limit >= 1 && limit <= 100 ? limit : 20,
    });

    // Mesmo resumo do catálogo (curtidas, comentários, *ByMe com login).
    const social = await this.modelInteractionService.getSocialSummaries(
      result.items.map((model) => model.id),
      req.userId,
    );

    return res.status(200).json({
      data: result.items.map((model) =>
        serializePublicDigitalModel(model, social.get(model.id)),
      ),
      pagination: result.pagination,
    });
  };

  public getSuggestions = async (req: AuthenticatedRequest, res: Response) => {
    const limit = Number(req.query.limit);

    const creators = await this.creatorService.getSuggestions(
      req.userId ?? null,
      Number.isInteger(limit) && limit >= 1 && limit <= 10 ? limit : 3,
    );

    return res.status(200).json({ data: creators });
  };
}
