import { Response } from "express";
import type { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { AppError } from "../errors/AppError";
import { ShippingRate } from "../models/ShippingRate";
import { ShippingService } from "../services/shippingService";
import {
  requireEnumValue,
  requireIntegerInRange,
  requireOptionalBoolean,
  requireUf,
} from "../validation/input";

const MAX_CENTS = 10_000_000; // R$ 100.000,00

export class ShippingController {
  private readonly shippingService = new ShippingService();

  private serialize(rate: ShippingRate) {
    return {
      region: rate.region,
      priceCents: rate.priceCents,
      deliveryDays: rate.deliveryDays,
      active: rate.active,
    };
  }

  public quote = async (req: AuthenticatedRequest, res: Response) => {
    const state = requireUf(req.query.state, "Informe uma UF válida (ex.: SP).");

    return res.status(200).json({ data: await this.shippingService.quote(state) });
  };

  public adminList = async (_req: AuthenticatedRequest, res: Response) => {
    const rates = await this.shippingService.list();

    return res.status(200).json({ data: rates.map((r) => this.serialize(r)) });
  };

  public adminUpdate = async (req: AuthenticatedRequest, res: Response) => {
    const region = requireEnumValue(
      String(req.params.region).toLowerCase(),
      ["n", "ne", "co", "se", "s"],
      "Região inválida.",
    ).toUpperCase() as ShippingRate["region"];

    const body = (req.body ?? {}) as Record<string, unknown>;
    const changes: Parameters<ShippingService["update"]>[1] = {};

    if (body.priceCents !== undefined) {
      changes.priceCents = requireIntegerInRange(
        body.priceCents,
        0,
        MAX_CENTS,
        "O valor do frete deve ser um número inteiro de centavos.",
      );
    }
    if (body.deliveryDays !== undefined) {
      changes.deliveryDays = requireIntegerInRange(
        body.deliveryDays,
        1,
        90,
        "O prazo deve ficar entre 1 e 90 dias úteis.",
      );
    }
    if (body.active !== undefined) {
      changes.active = requireOptionalBoolean(
        body.active,
        "active deve ser verdadeiro ou falso.",
      );
    }

    if (Object.keys(changes).length === 0) {
      throw new AppError("Informe ao menos um campo para alterar.", 400);
    }

    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    const rate = await this.shippingService.update(region, changes, req.userId);

    return res.status(200).json({ data: this.serialize(rate) });
  };
}
