import { Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { ModelInteractionService } from "../services/modelInteractionService";
import { requireUuid } from "../validation/input";

export class ModelInteractionController {
  private readonly modelInteractionService = new ModelInteractionService();

  private getModelId(req: Request) {
    return requireUuid(req.params.id, "Identificador do modelo inválido.");
  }

  private getUserId(req: AuthenticatedRequest) {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    return req.userId;
  }

  public getPublicState = async (req: Request, res: Response) => {
    const data = await this.modelInteractionService.getPublicState(
      this.getModelId(req),
    );

    return res.status(200).json({ data });
  };

  public getMyState = async (req: AuthenticatedRequest, res: Response) => {
    const data = await this.modelInteractionService.getUserState(
      this.getUserId(req),
      this.getModelId(req),
    );

    return res.status(200).json({ data });
  };

  public like = async (req: AuthenticatedRequest, res: Response) => {
    const data = await this.modelInteractionService.like(
      this.getUserId(req),
      this.getModelId(req),
    );

    return res.status(200).json({ data });
  };

  public unlike = async (req: AuthenticatedRequest, res: Response) => {
    const data = await this.modelInteractionService.unlike(
      this.getUserId(req),
      this.getModelId(req),
    );

    return res.status(200).json({ data });
  };

  public favorite = async (req: AuthenticatedRequest, res: Response) => {
    const data = await this.modelInteractionService.favorite(
      this.getUserId(req),
      this.getModelId(req),
    );

    return res.status(200).json({ data });
  };

  public unfavorite = async (req: AuthenticatedRequest, res: Response) => {
    const data = await this.modelInteractionService.unfavorite(
      this.getUserId(req),
      this.getModelId(req),
    );

    return res.status(200).json({ data });
  };
}
