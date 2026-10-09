import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { Payout } from "../models/Payout";
import { SellerPayoutProfile } from "../models/SellerPayoutProfile";
import { EarningsService } from "../services/earningsService";
import { PIX_KEY_TYPES, PayoutService } from "../services/payoutService";
import { requireEnumValue, requireTrimmedString } from "../validation/input";

export const serializePayout = (payout: Payout) => ({
  id: payout.id,
  sellerId: payout.sellerId,
  amountCents: payout.amountCents,
  itemCount: payout.itemCount,
  pixKeyType: payout.pixKeyType,
  pixKey: payout.pixKey,
  note: payout.note,
  paidAt: payout.paidAt,
});

const serializeProfile = (profile: SellerPayoutProfile) => ({
  pixKeyType: profile.pixKeyType,
  pixKey: profile.pixKey,
  updatedAt: profile.updatedAt,
});

export const parsePositiveInt = (
  value: unknown,
  fallback: number,
  max: number,
): number => {
  const parsed = typeof value === "string" ? Number(value) : Number.NaN;

  return Number.isInteger(parsed) && parsed >= 1
    ? Math.min(parsed, max)
    : fallback;
};

export class SellerDashboardController {
  private readonly earningsService = new EarningsService();
  private readonly payoutService = new PayoutService();

  private getUserId(req: AuthenticatedRequest): string {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    return req.userId;
  }

  public getBalance = async (req: AuthenticatedRequest, res: Response) => {
    const balance = await this.earningsService.getBalance(this.getUserId(req));

    return res.status(200).json({ data: balance });
  };

  public getSales = async (req: AuthenticatedRequest, res: Response) => {
    const result = await this.earningsService.getSales(
      this.getUserId(req),
      parsePositiveInt(req.query.page, 1, 100000),
      parsePositiveInt(req.query.limit, 20, 100),
    );

    return res.status(200).json({
      data: result.items,
      pagination: result.pagination,
    });
  };

  public getPayouts = async (req: AuthenticatedRequest, res: Response) => {
    const result = await this.payoutService.getSellerPayouts(
      this.getUserId(req),
      parsePositiveInt(req.query.page, 1, 100000),
      parsePositiveInt(req.query.limit, 20, 100),
    );

    return res.status(200).json({
      data: result.items.map((payout) => serializePayout(payout)),
      pagination: result.pagination,
    });
  };

  public getPayoutSettings = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const profile = await this.payoutService.getProfile(this.getUserId(req));

    return res.status(200).json({
      data: profile ? serializeProfile(profile) : null,
    });
  };

  public savePayoutSettings = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const pixKeyType = requireEnumValue(
      req.body.pixKeyType,
      PIX_KEY_TYPES,
      "O tipo da chave Pix deve ser cpf, cnpj, email, phone ou random.",
    );
    const pixKey = requireTrimmedString(
      req.body.pixKey,
      "Informe a chave Pix.",
    );

    const profile = await this.payoutService.saveProfile(
      this.getUserId(req),
      pixKeyType,
      pixKey,
    );

    return res.status(200).json({ data: serializeProfile(profile) });
  };
}
