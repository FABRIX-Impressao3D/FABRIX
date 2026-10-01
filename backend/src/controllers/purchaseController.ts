import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { PurchaseService } from "../services/purchaseService";
import { requireUuid } from "../validation/input";

export class PurchaseController {
  private readonly purchaseService: PurchaseService;

  constructor() {
    this.purchaseService = new PurchaseService();
  }

  private getUserId(req: AuthenticatedRequest): string {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }
    return req.userId;
  }

  public getLibrary = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const library = await this.purchaseService.getLibrary(userId);

    return res.status(200).json({
      data: library,
    });
  };

  public getDownloadAuthorization = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const userId = this.getUserId(req);
    const { id } = req.params;

    const normalizedId = requireUuid(id, "Identificador do modelo inválido.");

    const authResult = await this.purchaseService.getDownloadAuthorization(
      userId,
      normalizedId,
    );

    return res.status(200).json({
      data: authResult,
    });
  };
}
