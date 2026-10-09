import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { DigitalModel, DigitalModelStatus } from "../models/DigitalModel";
import { User } from "../models/User";
import { serializeSellerDigitalModel } from "../serializers/digitalModelSerializer";
import { ModerationService } from "../services/moderationService";
import {
  requireEnumValue,
  requireTrimmedString,
  requireUuid,
} from "../validation/input";
import { PayoutService } from "../services/payoutService";
import { parsePositiveInt, serializePayout } from "./sellerDashboardController";

const MODEL_STATUSES: DigitalModelStatus[] = [
  "draft",
  "pending_review",
  "published",
  "rejected",
  "suspended",
  "archived",
];

export class AdminController {
  private readonly moderationService = new ModerationService();
  private readonly payoutService = new PayoutService();

  private getAdminId(req: AuthenticatedRequest): string {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    return req.userId;
  }

  private getId(req: AuthenticatedRequest, name: "id" | "userId"): string {
    return requireUuid(req.params[name], "Identificador inválido.");
  }

  private getReason(req: AuthenticatedRequest): string {
    const reason = requireTrimmedString(
      req.body.reason,
      "Informe o motivo da decisão.",
    );

    if (reason.length > 500) {
      throw new AppError("O motivo pode ter no máximo 500 caracteres.", 400);
    }

    return reason;
  }

  private parsePositiveInt(value: unknown, fallback: number, max: number) {
    const parsed = typeof value === "string" ? Number(value) : Number.NaN;

    return Number.isInteger(parsed) && parsed >= 1
      ? Math.min(parsed, max)
      : fallback;
  }

  private serializeModel(model: DigitalModel) {
    const seller = model.get("seller") as User | undefined;

    return {
      ...serializeSellerDigitalModel(model),
      seller: seller
        ? {
            id: seller.id,
            name: seller.name,
            email: seller.email,
            sellerAuthorized: seller.sellerAuthorized,
          }
        : null,
    };
  }

  public listModels = async (req: AuthenticatedRequest, res: Response) => {
    const status =
      typeof req.query.status === "string"
        ? requireEnumValue(req.query.status, MODEL_STATUSES, "Status inválido.")
        : "pending_review";

    const result = await this.moderationService.listModels(
      status,
      this.parsePositiveInt(req.query.page, 1, 100000),
      this.parsePositiveInt(req.query.limit, 20, 100),
    );

    return res.status(200).json({
      data: result.items.map((model) => this.serializeModel(model)),
      pagination: result.pagination,
    });
  };

  public getModelFile = async (req: AuthenticatedRequest, res: Response) => {
    const result = await this.moderationService.getFileUrl(
      this.getId(req, "id"),
    );

    return res.status(200).json({ data: result });
  };

  public approveModel = async (req: AuthenticatedRequest, res: Response) => {
    const model = await this.moderationService.approve(
      this.getId(req, "id"),
      this.getAdminId(req),
    );

    return res.status(200).json({ data: this.serializeModel(model) });
  };

  public rejectModel = async (req: AuthenticatedRequest, res: Response) => {
    const model = await this.moderationService.reject(
      this.getId(req, "id"),
      this.getAdminId(req),
      this.getReason(req),
    );

    return res.status(200).json({ data: this.serializeModel(model) });
  };

  public suspendModel = async (req: AuthenticatedRequest, res: Response) => {
    const model = await this.moderationService.suspend(
      this.getId(req, "id"),
      this.getAdminId(req),
      this.getReason(req),
    );

    return res.status(200).json({ data: this.serializeModel(model) });
  };

  public restoreModel = async (req: AuthenticatedRequest, res: Response) => {
    const model = await this.moderationService.restore(
      this.getId(req, "id"),
      this.getAdminId(req),
    );

    return res.status(200).json({ data: this.serializeModel(model) });
  };

  public revokeSeller = async (req: AuthenticatedRequest, res: Response) => {
    const user = await this.moderationService.revokeSeller(
      this.getAdminId(req),
      this.getId(req, "userId"),
      this.getReason(req),
    );

    return res.status(200).json({
      data: { id: user.id, sellerAuthorized: user.sellerAuthorized },
    });
  };

  public restoreSeller = async (req: AuthenticatedRequest, res: Response) => {
    const user = await this.moderationService.restoreSeller(
      this.getAdminId(req),
      this.getId(req, "userId"),
    );

    return res.status(200).json({
      data: { id: user.id, sellerAuthorized: user.sellerAuthorized },
    });
  };

  public getPayoutSummary = async (
    _req: AuthenticatedRequest,
    res: Response,
  ) => {
    const summary = await this.payoutService.getSummary();

    return res.status(200).json({ data: summary });
  };

  public createPayout = async (req: AuthenticatedRequest, res: Response) => {
    const sellerId = requireUuid(
      req.body.sellerId,
      "O identificador do vendedor é inválido.",
    );

    const expectedAmountCents = req.body.expectedAmountCents;

    if (!Number.isInteger(expectedAmountCents) || expectedAmountCents < 1) {
      throw new AppError(
        "Informe expectedAmountCents com o valor, em centavos, que você pagou.",
        400,
      );
    }

    const note =
      typeof req.body.note === "string" && req.body.note.trim()
        ? req.body.note.trim().slice(0, 500)
        : null;

    const payout = await this.payoutService.createPayout(
      this.getAdminId(req),
      sellerId,
      expectedAmountCents,
      note,
    );

    return res.status(201).json({ data: serializePayout(payout) });
  };

  public listPayouts = async (req: AuthenticatedRequest, res: Response) => {
    const sellerId =
      typeof req.query.sellerId === "string"
        ? requireUuid(req.query.sellerId, "Identificador do vendedor inválido.")
        : undefined;

    const result = await this.payoutService.getAdminHistory(
      sellerId,
      parsePositiveInt(req.query.page, 1, 100000),
      parsePositiveInt(req.query.limit, 20, 100),
    );

    return res.status(200).json({
      data: result.items.map((payout) => serializePayout(payout)),
      pagination: result.pagination,
    });
  };
}
