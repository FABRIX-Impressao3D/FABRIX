import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { ShippingRate } from "../models/ShippingRate";
import { regionOfState, ShippingRegion } from "../utils/regions";
import { AuditLogService } from "./auditLogService";

export interface ShippingQuote {
  region: ShippingRegion;
  priceCents: number;
  deliveryDays: number;
}

export class ShippingService {
  // Frete fixo da região da UF de destino.
  public async quote(state: string): Promise<ShippingQuote> {
    const region = regionOfState(state);

    if (!region) {
      throw new AppError("UF de entrega inválida.", 400);
    }

    const rate = await ShippingRate.findOne({ where: { region } });

    if (!rate || !rate.active) {
      throw new AppError(
        "Ainda não entregamos nesta região. Fale com a equipe.",
        422,
      );
    }

    return {
      region,
      priceCents: rate.priceCents,
      deliveryDays: rate.deliveryDays,
    };
  }

  public async list(): Promise<ShippingRate[]> {
    return ShippingRate.findAll({ order: [["priceCents", "ASC"]] });
  }

  public async update(
    region: ShippingRegion,
    changes: Partial<{
      priceCents: number;
      deliveryDays: number;
      active: boolean;
    }>,
    adminId: string,
  ): Promise<ShippingRate> {
    const rate = await ShippingRate.findOne({ where: { region } });

    if (!rate) {
      throw new AppError("Tarifa de frete não encontrada.", 404);
    }

    const before = rate.get({ plain: true }) as unknown as Record<string, unknown>;
    const diff: Record<string, { from: unknown; to: unknown }> = {};
    for (const [key, value] of Object.entries(changes)) {
      if (value !== undefined && before[key] !== value) {
        diff[key] = { from: before[key], to: value };
      }
    }

    await sequelize.transaction(async (transaction) => {
      await rate.update(changes, { transaction });
      await new AuditLogService().record(
        {
          actorId: adminId,
          action: "shipping_rate.updated",
          targetType: "shipping_rate",
          targetId: rate.id,
          metadata: { region, changes: diff },
        },
        transaction,
      );
    });

    return rate;
  }
}
