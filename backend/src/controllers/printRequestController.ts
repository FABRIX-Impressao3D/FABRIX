import { Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { PrintRequestService } from "../services/printRequestService";
import { PrintRequest, PrintMaterial } from "../models/PrintRequest";
import { DigitalModel } from "../models/DigitalModel";
import { requireUuid } from "../validation/input";

export class PrintRequestController {
  private readonly printRequestService: PrintRequestService;

  constructor() {
    this.printRequestService = new PrintRequestService();
  }

  private getUserId(req: AuthenticatedRequest): string {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }
    return req.userId;
  }

  private getId(req: Request): string {
    const { id } = req.params;
    return requireUuid(id, "Identificador inválido.");
  }

  private serialize(request: PrintRequest) {
    const digitalModel = request.get("digitalModel") as
      | DigitalModel
      | undefined;

    return {
      id: request.id,
      userId: request.userId,
      digitalModelId: request.digitalModelId,
      customFileKey: request.customFileKey,
      material: request.material,
      color: request.color,
      infillPercentage: request.infillPercentage,
      layerHeightMm: Number(request.layerHeightMm),
      quantity: request.quantity,
      notes: request.notes,
      shippingAddress: request.shippingAddress,
      trackingCode: request.trackingCode,
      estimatedPriceCents: request.estimatedPriceCents,
      status: request.status,
      digitalModel: digitalModel
        ? {
            id: digitalModel.id,
            title: digitalModel.title,
            thumbnailUrl: digitalModel.thumbnailUrl,
          }
        : null,
      createdAt: request.createdAt,
      updatedAt: request.updatedAt,
    };
  }

  public estimate = async (req: Request, res: Response) => {
    const { material, infillPercentage, layerHeightMm, quantity } = req.body;

    if (typeof material !== "string") {
      throw new AppError("O material de impressão é obrigatório.", 400);
    }

    const estimate = this.printRequestService.calculateEstimatedPrice({
      material: material as PrintMaterial,
      infillPercentage:
        typeof infillPercentage === "number" ? infillPercentage : undefined,
      layerHeightMm:
        typeof layerHeightMm === "number" ? layerHeightMm : undefined,
      quantity: typeof quantity === "number" ? quantity : undefined,
    });

    return res.status(200).json({
      data: estimate,
    });
  };

  public create = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const {
      digitalModelId,
      customFileKey,
      material,
      color,
      infillPercentage,
      layerHeightMm,
      quantity,
      notes,
      shippingAddress,
    } = req.body;

    if (typeof material !== "string") {
      throw new AppError("O material de impressão é obrigatório.", 400);
    }

    if (typeof shippingAddress !== "string" || !shippingAddress.trim()) {
      throw new AppError("O endereço de entrega é obrigatório.", 400);
    }

    const printRequest = await this.printRequestService.create(userId, {
      digitalModelId:
        digitalModelId === undefined || digitalModelId === null
          ? null
          : requireUuid(
              digitalModelId,
              "O identificador do modelo digital é inválido.",
            ),
      customFileKey:
        typeof customFileKey === "string" ? customFileKey.trim() : null,
      material: material.trim() as PrintMaterial,
      color: typeof color === "string" ? color.trim() : undefined,
      infillPercentage:
        typeof infillPercentage === "number" ? infillPercentage : undefined,
      layerHeightMm:
        typeof layerHeightMm === "number" ? layerHeightMm : undefined,
      quantity: typeof quantity === "number" ? quantity : undefined,
      notes: typeof notes === "string" ? notes.trim() : null,
      shippingAddress: shippingAddress.trim(),
    });

    return res.status(201).json({
      data: this.serialize(printRequest),
    });
  };

  public getMine = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const requests = await this.printRequestService.getMine(userId);

    return res.status(200).json({
      data: requests.map((r) => this.serialize(r)),
    });
  };

  public getById = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const id = this.getId(req);

    const request = await this.printRequestService.getByIdAndUser(id, userId);

    return res.status(200).json({
      data: this.serialize(request),
    });
  };

  public cancel = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const id = this.getId(req);

    const request = await this.printRequestService.cancel(id, userId);

    return res.status(200).json({
      data: this.serialize(request),
    });
  };
}
