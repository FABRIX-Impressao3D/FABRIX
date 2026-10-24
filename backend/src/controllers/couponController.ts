import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { Coupon } from "../models/Coupon";
import { CartService } from "../services/cartService";
import { CouponInput, CouponService } from "../services/couponService";
import {
  requireCouponCode,
  requireEnumValue,
  requireIntegerInRange,
  requireIsoDate,
  requireUuid,
} from "../validation/input";

const MAX_CENTS = 100_000_000; // R$ 1.000.000,00

export class CouponController {
  private readonly couponService = new CouponService();
  private readonly cartService = new CartService();

  private serialize(coupon: Coupon, used?: number, discountCents?: number) {
    return {
      id: coupon.id,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      minOrderCents: coupon.minOrderCents,
      maxRedemptions: coupon.maxRedemptions,
      maxPerUser: coupon.maxPerUser,
      startsAt: coupon.startsAt,
      expiresAt: coupon.expiresAt,
      active: coupon.active,
      ...(used !== undefined && { used }),
      ...(discountCents !== undefined && { discountCents }),
      createdAt: coupon.createdAt,
      updatedAt: coupon.updatedAt,
    };
  }

  // Simula o desconto sobre o carrinho atual, sem gravar nada.
  public validate = async (req: AuthenticatedRequest, res: Response) => {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    const code = requireCouponCode(req.body?.code, "Informe um cupom válido.");
    const cart = await this.cartService.getCart(req.userId);

    if (cart.items.length === 0) {
      throw new AppError("O carrinho está vazio.", 400);
    }

    const result = await this.couponService.apply(
      req.userId,
      code,
      cart.totalPriceCents,
    );

    return res.status(200).json({
      data: {
        code: result.coupon.code,
        type: result.coupon.type,
        subtotalCents: result.subtotalCents,
        discountCents: result.discountCents,
        totalCents: result.totalCents,
      },
    });
  };

  // ----- Admin -----

  private parseInput(body: Record<string, unknown>, partial: boolean) {
    const data: CouponInput = {};

    if (!partial || body.code !== undefined) {
      data.code = requireCouponCode(
        body.code,
        "O código deve ter de 3 a 32 caracteres (letras, números, _ e -).",
      );
    }

    if (!partial || body.type !== undefined) {
      data.type = requireEnumValue(
        body.type,
        ["percent", "fixed"] as const,
        "O tipo deve ser percent ou fixed.",
      );
    }

    if (!partial || body.value !== undefined) {
      data.value = requireIntegerInRange(
        body.value,
        1,
        MAX_CENTS,
        "O valor deve ser um inteiro positivo (percentual de 1 a 100, ou centavos).",
      );
    }

    if (body.minOrderCents !== undefined) {
      data.minOrderCents = requireIntegerInRange(
        body.minOrderCents,
        0,
        MAX_CENTS,
        "O valor mínimo do pedido é inválido.",
      );
    }

    if (body.maxRedemptions !== undefined) {
      data.maxRedemptions =
        body.maxRedemptions === null
          ? null
          : requireIntegerInRange(
              body.maxRedemptions,
              1,
              1_000_000,
              "O limite de usos é inválido.",
            );
    }

    if (body.maxPerUser !== undefined) {
      data.maxPerUser = requireIntegerInRange(
        body.maxPerUser,
        1,
        1000,
        "O limite por usuário é inválido.",
      );
    }

    if (body.startsAt !== undefined) {
      data.startsAt =
        body.startsAt === null
          ? null
          : requireIsoDate(body.startsAt, "A data de início é inválida.");
    }

    if (body.expiresAt !== undefined) {
      data.expiresAt =
        body.expiresAt === null
          ? null
          : requireIsoDate(body.expiresAt, "A data de validade é inválida.");
    }

    if (body.active !== undefined) {
      if (typeof body.active !== "boolean") {
        throw new AppError("O campo active deve ser verdadeiro ou falso.", 400);
      }
      data.active = body.active;
    }

    if (
      data.type === "percent" &&
      data.value !== undefined &&
      data.value > 100
    ) {
      throw new AppError("Cupom percentual deve ter valor de 1 a 100.", 400);
    }

    if (data.startsAt && data.expiresAt && data.expiresAt <= data.startsAt) {
      throw new AppError("A validade deve ser depois do início.", 400);
    }

    return data;
  }

  public adminList = async (_req: AuthenticatedRequest, res: Response) => {
    const rows = await this.couponService.list();

    return res.status(200).json({
      data: rows.map((row) =>
        this.serialize(row.coupon, row.used, row.discountCents),
      ),
    });
  };

  public adminCreate = async (req: AuthenticatedRequest, res: Response) => {
    const data = this.parseInput(req.body ?? {}, false) as Required<
      Pick<CouponInput, "code" | "type" | "value">
    > &
      CouponInput;

    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    const coupon = await this.couponService.create(data, req.userId);

    return res.status(201).json({ data: this.serialize(coupon, 0) });
  };

  public adminUpdate = async (req: AuthenticatedRequest, res: Response) => {
    const id = requireUuid(req.params.id, "Identificador do cupom inválido.");

    if (req.body?.code !== undefined) {
      throw new AppError("O código do cupom não pode ser alterado.", 400);
    }

    const data = this.parseInput(req.body ?? {}, true);

    if (Object.keys(data).length === 0) {
      throw new AppError("Informe ao menos um campo para alterar.", 400);
    }

    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    const coupon = await this.couponService.update(id, data, req.userId);

    return res.status(200).json({ data: this.serialize(coupon) });
  };
}
