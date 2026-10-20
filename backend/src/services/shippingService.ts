import { AppError } from "../errors/AppError";
import { ShippingRate } from "../models/ShippingRate";
import { regionOfState, ShippingRegion } from "../utils/regions";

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
  ): Promise<ShippingRate> {
    const rate = await ShippingRate.findOne({ where: { region } });

    if (!rate) {
      throw new AppError("Tarifa de frete não encontrada.", 404);
    }

    await rate.update(changes);

    return rate;
  }
}
