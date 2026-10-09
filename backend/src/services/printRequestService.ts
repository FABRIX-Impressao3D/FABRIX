import { AppError } from "../errors/AppError";
import { BaseService } from "./baseService";
import {
  PrintRequest,
  PrintMaterial,
  PrintRequestStatus,
} from "../models/PrintRequest";
import { DigitalModel } from "../models/DigitalModel";
import { User } from "../models/User";
import { UploadService } from "./uploadService";

export interface EstimatePriceInput {
  material: PrintMaterial;
  infillPercentage?: number;
  layerHeightMm?: number;
  quantity?: number;
}

export interface EstimatePriceResult {
  estimatedPriceCents: number;
  unitPriceCents: number;
  setupFeeCents: number;
}

export interface CreatePrintRequestData {
  digitalModelId?: string | null;
  customFileKey?: string | null;
  material: PrintMaterial;
  color?: string;
  infillPercentage?: number;
  layerHeightMm?: number;
  quantity?: number;
  notes?: string | null;
  shippingAddress: string;
}

export const isDigitalModelAvailableForPrint = (
  status: DigitalModel["status"],
  sellerAuthorized: boolean,
): boolean => status === "published" && sellerAuthorized;

export class PrintRequestService extends BaseService<PrintRequest> {
  constructor() {
    super(PrintRequest);
  }

  /**
   * Motor de cálculo de orçamento baseado nos parâmetros da manufatura 3D
   */
  public calculateEstimatedPrice(
    input: EstimatePriceInput,
  ): EstimatePriceResult {
    const validMaterials: Record<PrintMaterial, number> = {
      pla: 2000, // R$ 20,00 base
      petg: 2500, // R$ 25,00 base
      abs: 2500, // R$ 25,00 base
      tpu: 3500, // R$ 35,00 base
      resin: 4500, // R$ 45,00 base
    };

    const materialBasePrice = validMaterials[input.material];
    if (!materialBasePrice) {
      throw new AppError("Material de impressão inválido.", 400);
    }

    const infill = input.infillPercentage ?? 20;
    if (infill < 10 || infill > 100) {
      throw new AppError(
        "A porcentagem de preenchimento deve estar entre 10% e 100%.",
        400,
      );
    }

    const layerHeight = input.layerHeightMm ?? 0.2;
    if (layerHeight <= 0 || layerHeight > 0.4) {
      throw new AppError(
        "A altura de camada deve estar entre 0.05mm e 0.40mm.",
        400,
      );
    }

    const quantity = input.quantity ?? 1;
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new AppError(
        "A quantidade deve ser um número inteiro maior que zero.",
        400,
      );
    }

    // Fator de preenchimento: 20% é a base (fator 1.0)
    const infillFactor = 1 + (infill - 20) * 0.005;

    // Fator de altura de camada: 0.20mm é a base (fator 1.0)
    const layerFactor = 0.2 / layerHeight;

    // Taxa de setup da impressora: R$ 15,00 fixos
    const setupFeeCents = 1500;

    const unitPriceCents = Math.round(
      materialBasePrice * infillFactor * layerFactor,
    );
    const estimatedPriceCents = setupFeeCents + unitPriceCents * quantity;

    return {
      estimatedPriceCents,
      unitPriceCents,
      setupFeeCents,
    };
  }

  public async create(
    userId: string,
    data: CreatePrintRequestData,
  ): Promise<PrintRequest> {
    if (!data.digitalModelId && !data.customFileKey) {
      throw new AppError(
        "É necessário informar um modelo da plataforma (digitalModelId) ou um arquivo próprio (customFileKey).",
        400,
      );
    }

    if (data.customFileKey) {
      await new UploadService().assertOwned(
        userId,
        data.customFileKey,
        "model",
      );
    }

    if (data.digitalModelId) {
      const model = await DigitalModel.findByPk(data.digitalModelId, {
        include: [
          {
            model: User,
            as: "seller",
            attributes: ["id", "sellerAuthorized"],
          },
        ],
      });
      if (!model) {
        throw new AppError("Modelo digital informado não foi encontrado.", 404);
      }

      const seller = model.get("seller") as User | undefined;
      if (
        !isDigitalModelAvailableForPrint(
          model.status,
          seller?.sellerAuthorized ?? false,
        )
      ) {
        throw new AppError(
          "O modelo digital informado não está disponível para impressão.",
          400,
        );
      }
    }

    if (!data.shippingAddress || !data.shippingAddress.trim()) {
      throw new AppError("O endereço de entrega é obrigatório.", 400);
    }

    const { estimatedPriceCents } = this.calculateEstimatedPrice({
      material: data.material,
      infillPercentage: data.infillPercentage,
      layerHeightMm: data.layerHeightMm,
      quantity: data.quantity,
    });

    const printRequest = await this.model.create({
      userId,
      digitalModelId: data.digitalModelId ?? null,
      customFileKey: data.customFileKey ? data.customFileKey.trim() : null,
      material: data.material,
      color: data.color ? data.color.trim() : "Preto",
      infillPercentage: data.infillPercentage ?? 20,
      layerHeightMm: data.layerHeightMm ?? 0.2,
      quantity: data.quantity ?? 1,
      notes: data.notes ? data.notes.trim() : null,
      shippingAddress: data.shippingAddress.trim(),
      estimatedPriceCents,
      status: "requested",
    });

    await printRequest.reload({
      include: [
        {
          model: DigitalModel,
          as: "digitalModel",
          attributes: ["id", "title", "thumbnailUrl"],
        },
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email"],
        },
      ],
    });

    return printRequest;
  }

  public async getMine(userId: string): Promise<PrintRequest[]> {
    return this.model.findAll({
      where: { userId },
      include: [
        {
          model: DigitalModel,
          as: "digitalModel",
          attributes: ["id", "title", "thumbnailUrl"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });
  }

  public async getByIdAndUser(
    id: string,
    userId: string,
  ): Promise<PrintRequest> {
    const request = await this.model.findByPk(id, {
      include: [
        {
          model: DigitalModel,
          as: "digitalModel",
          attributes: ["id", "title", "thumbnailUrl"],
        },
      ],
    });

    if (!request) {
      throw new AppError("Solicitação de impressão não encontrada.", 404);
    }

    if (request.userId !== userId) {
      throw new AppError(
        "Você não tem permissão para visualizar esta solicitação.",
        403,
      );
    }

    return request;
  }

  public async cancel(id: string, userId: string): Promise<PrintRequest> {
    const request = await this.getByIdAndUser(id, userId);

    const cancelableStatuses: PrintRequestStatus[] = ["requested", "quoted"];
    if (!cancelableStatuses.includes(request.status)) {
      throw new AppError(
        "Não é possível cancelar uma solicitação que já está em produção ou enviada.",
        400,
      );
    }

    await request.update({ status: "canceled" });
    return request;
  }
}
