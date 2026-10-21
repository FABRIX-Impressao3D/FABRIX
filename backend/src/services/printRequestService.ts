import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { BaseService } from "./baseService";
import {
  PrintRequest,
  PrintMaterial,
  PrintRequestStatus,
} from "../models/PrintRequest";
import { DigitalModel } from "../models/DigitalModel";
import { User } from "../models/User";
import { PurchaseService } from "./purchaseService";
import { expireCheckoutSession } from "./stripeHelpers";
import { UploadService } from "./uploadService";
import { Upload } from "../models/Upload";
import { ShippingService } from "./shippingService";
import type { AddressFields } from "../models/Address";
import {
  AddressService,
  formatAddressText,
  snapshotOf,
} from "./addressService";
import { env } from "../config/env";
import type { MeshAnalysis, MeshWarning } from "../utils/mesh/meshAccumulator";

export const MAX_PRINT_QUANTITY = 100;

export const MIN_SCALE_PERCENT = 10;
export const MAX_SCALE_PERCENT = 1000;

// Centavos por cm³ (preenchimento de 20% e camada de 0,20 mm), já com o
// tempo de máquina. Peça pequena paga no mínimo o valor abaixo por unidade.
const VOLUME_RATE_CENTS: Record<PrintMaterial, number> = {
  pla: 60,
  petg: 75,
  abs: 75,
  tpu: 105,
  resin: 135,
};
const MIN_UNIT_PRICE_CENTS = 500;

export interface EstimatePriceInput {
  material: PrintMaterial;
  infillPercentage?: number;
  layerHeightMm?: number;
  quantity?: number;
  // Volume de UMA peça, já escalado. Sem ele vale a fórmula por material.
  volumeCm3?: number | null;
}

export interface EstimatePriceResult {
  estimatedPriceCents: number;
  unitPriceCents: number;
  setupFeeCents: number;
}

export interface ScaleInput {
  scalePercent?: number;
  targetHeightMm?: number;
}

export interface ScaleResult {
  scalePercent: number;
  finalSizeMm: { x: number; y: number; z: number };
  volumeCm3: number;
  warnings: MeshWarning[];
}

const round = (value: number, digits: number): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

export interface SourceInput {
  digitalModelId?: string | null;
  customFileKey?: string | null;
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
  // Destino: um endereço cadastrado, um endereço completo ou (legado) texto.
  addressId?: string | null;
  address?: AddressFields | null;
  shippingAddress?: string | null;
  scalePercent?: number;
  targetHeightMm?: number;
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

    // hasOwn: evita aceitar nomes herdados do Object, como "constructor".
    if (!Object.hasOwn(validMaterials, input.material)) {
      throw new AppError("Material de impressão inválido.", 400);
    }

    const materialBasePrice = validMaterials[input.material];

    const infill = input.infillPercentage ?? 20;
    if (!Number.isInteger(infill) || infill < 10 || infill > 100) {
      throw new AppError(
        "A porcentagem de preenchimento deve ser um número inteiro entre 10% e 100%.",
        400,
      );
    }

    const layerHeight = input.layerHeightMm ?? 0.2;
    // A coluna guarda 2 casas decimais: valores com mais casas seriam
    // arredondados no banco e o preço calculado não bateria com o salvo.
    if (
      !Number.isFinite(layerHeight) ||
      layerHeight < 0.05 ||
      layerHeight > 0.4 ||
      Math.round(layerHeight * 100) / 100 !== layerHeight
    ) {
      throw new AppError(
        "A altura de camada deve estar entre 0.05mm e 0.40mm, com até 2 casas decimais.",
        400,
      );
    }

    const quantity = input.quantity ?? 1;
    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_PRINT_QUANTITY
    ) {
      throw new AppError(
        `A quantidade deve ser um número inteiro entre 1 e ${MAX_PRINT_QUANTITY}.`,
        400,
      );
    }

    // Fator de preenchimento: 20% é a base (fator 1.0)
    const infillFactor = 1 + (infill - 20) * 0.005;

    // Fator de altura de camada: 0.20mm é a base (fator 1.0)
    const layerFactor = 0.2 / layerHeight;

    // Taxa de setup da impressora: R$ 15,00 fixos
    const setupFeeCents = 1500;

    const hasVolume =
      typeof input.volumeCm3 === "number" && input.volumeCm3 > 0;

    const unitPriceCents = hasVolume
      ? Math.max(
          MIN_UNIT_PRICE_CENTS,
          Math.round(
            (input.volumeCm3 as number) *
              VOLUME_RATE_CENTS[input.material] *
              infillFactor *
              layerFactor,
          ),
        )
      : Math.round(materialBasePrice * infillFactor * layerFactor);
    const estimatedPriceCents = setupFeeCents + unitPriceCents * quantity;

    return {
      estimatedPriceCents,
      unitPriceCents,
      setupFeeCents,
    };
  }

  // Confere a origem do arquivo (posse, disponibilidade e licença) e devolve
  // a análise da malha, quando existir.
  public async resolveSource(
    userId: string,
    data: SourceInput,
  ): Promise<MeshAnalysis | null> {
    if (!data.digitalModelId && !data.customFileKey) {
      throw new AppError(
        "É necessário informar um modelo da plataforma (digitalModelId) ou um arquivo próprio (customFileKey).",
        400,
      );
    }

    let analysis: MeshAnalysis | null = null;

    if (data.customFileKey) {
      if (!data.customFileKey.startsWith("print-files/")) {
        throw new AppError("A chave do arquivo de impressão é inválida.", 400);
      }

      const upload = await new UploadService().assertOwned(
        userId,
        data.customFileKey,
        "model",
      );
      analysis = upload.analysis;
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

      // Imprimir um modelo da plataforma exige a licença dele: compra paga
      // (ou ser o próprio autor). Senão o vendedor não receberia nada.
      if (model.sellerId !== userId) {
        const owned = await new PurchaseService().getOwnedModelIds(userId, [
          model.id,
        ]);

        if (!owned.has(model.id)) {
          throw new AppError(
            "Para imprimir este modelo, adquira-o primeiro.",
            403,
          );
        }
      }

      // A análise do arquivo do modelo foi feita quando o vendedor o enviou.
      const modelUpload = await Upload.findOne({
        where: { fileKey: model.fileKey },
        attributes: ["analysis"],
      });
      analysis = modelUpload?.analysis ?? null;
    }

    return analysis;
  }

  // Aplica a escala (percentual ou altura final desejada) sobre a análise e
  // confere se a peça cabe na impressora. O volume cresce ao cubo da escala.
  public applyScale(
    analysis: MeshAnalysis | null,
    input: ScaleInput,
  ): ScaleResult | null {
    const { scalePercent, targetHeightMm } = input;

    if (scalePercent !== undefined && targetHeightMm !== undefined) {
      throw new AppError(
        "Informe a escala em percentual ou a altura final, não os dois.",
        400,
      );
    }

    if (!analysis) {
      if (scalePercent !== undefined && scalePercent !== 100) {
        throw new AppError(
          "Este arquivo não tem dimensões conhecidas, então a escala não pode ser alterada.",
          400,
        );
      }
      if (targetHeightMm !== undefined) {
        throw new AppError(
          "Este arquivo não tem dimensões conhecidas, então a altura final não pode ser definida.",
          400,
        );
      }
      return null;
    }

    let percent = scalePercent ?? 100;

    if (targetHeightMm !== undefined) {
      if (!Number.isFinite(targetHeightMm) || targetHeightMm <= 0) {
        throw new AppError("A altura final deve ser maior que zero.", 400);
      }
      if (analysis.boundingBoxMm.z <= 0) {
        throw new AppError(
          "O modelo não tem altura para calcular a escala.",
          400,
        );
      }
      percent = round((targetHeightMm / analysis.boundingBoxMm.z) * 100, 2);
    }

    if (
      !Number.isFinite(percent) ||
      percent < MIN_SCALE_PERCENT ||
      percent > MAX_SCALE_PERCENT
    ) {
      throw new AppError(
        `A escala deve ficar entre ${MIN_SCALE_PERCENT}% e ${MAX_SCALE_PERCENT}%.`,
        400,
      );
    }

    if (round(percent, 2) !== percent) {
      throw new AppError("A escala aceita até 2 casas decimais.", 400);
    }

    const factor = percent / 100;
    const finalSizeMm = {
      x: round(analysis.boundingBoxMm.x * factor, 2),
      y: round(analysis.boundingBoxMm.y * factor, 2),
      z: round(analysis.boundingBoxMm.z * factor, 2),
    };

    const { bedXMm, bedYMm, bedZMm } = env.print;
    const [low, high] = [finalSizeMm.x, finalSizeMm.y].sort((a, b) => a - b);
    const [bedLow, bedHigh] = [bedXMm, bedYMm].sort((a, b) => a - b);

    if (low > bedLow || high > bedHigh || finalSizeMm.z > bedZMm) {
      throw new AppError(
        `O modelo (${finalSizeMm.x} × ${finalSizeMm.y} × ${finalSizeMm.z} mm) não cabe na área de impressão de ${bedXMm} × ${bedYMm} × ${bedZMm} mm. Reduza a escala.`,
        400,
      );
    }

    return {
      scalePercent: percent,
      finalSizeMm,
      volumeCm3: round(analysis.volumeCm3 * factor ** 3, 3),
      warnings: analysis.warnings,
    };
  }

  private async resolveDestination(
    userId: string,
    data: CreatePrintRequestData,
  ): Promise<{
    text: string;
    snapshot: AddressFields | null;
    addressId: string | null;
  }> {
    if (data.addressId) {
      const saved = await new AddressService().getOwned(userId, data.addressId);
      const snapshot = snapshotOf(saved);

      return {
        text: formatAddressText(snapshot),
        snapshot,
        addressId: saved.id,
      };
    }

    if (data.address) {
      return {
        text: formatAddressText(data.address),
        snapshot: snapshotOf(data.address),
        addressId: null,
      };
    }

    if (!data.shippingAddress || !data.shippingAddress.trim()) {
      throw new AppError("O endereço de entrega é obrigatório.", 400);
    }

    return { text: data.shippingAddress.trim(), snapshot: null, addressId: null };
  }

  public async create(
    userId: string,
    data: CreatePrintRequestData,
  ): Promise<PrintRequest> {
    const analysis = await this.resolveSource(userId, data);

    const destination = await this.resolveDestination(userId, data);

    // Frete da região do destino, congelado no pedido. Só há UF quando o
    // endereço veio estruturado (cadastrado ou completo).
    const shipping = destination.snapshot
      ? await new ShippingService().quote(destination.snapshot.state)
      : null;

    const scale = this.applyScale(analysis, {
      scalePercent: data.scalePercent,
      targetHeightMm: data.targetHeightMm,
    });

    const { estimatedPriceCents } = this.calculateEstimatedPrice({
      material: data.material,
      infillPercentage: data.infillPercentage,
      layerHeightMm: data.layerHeightMm,
      quantity: data.quantity,
      volumeCm3: scale?.volumeCm3,
    });

    const printRequest = await this.model.create({
      analysis,
      scalePercent: scale?.scalePercent ?? 100,
      finalSizeMm: scale?.finalSizeMm ?? null,
      volumeCm3: scale?.volumeCm3 ?? null,
      userId,
      digitalModelId: data.digitalModelId ?? null,
      customFileKey: data.customFileKey ? data.customFileKey.trim() : null,
      material: data.material,
      color: data.color ? data.color.trim() : "Preto",
      infillPercentage: data.infillPercentage ?? 20,
      layerHeightMm: data.layerHeightMm ?? 0.2,
      quantity: data.quantity ?? 1,
      notes: data.notes ? data.notes.trim() : null,
      shippingAddress: destination.text,
      shippingTo: destination.snapshot,
      shippingCents: shipping?.priceCents ?? 0,
      shippingDays: shipping?.deliveryDays ?? null,
      shippingRegion: shipping?.region ?? null,
      addressId: destination.addressId,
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
    const canceled = await sequelize.transaction(async (transaction) => {
      // Trava a solicitação: cancelar e pagar ao mesmo tempo não se atropelam.
      const request = await this.model.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!request) {
        throw new AppError("Solicitação de impressão não encontrada.", 404);
      }

      if (request.userId !== userId) {
        throw new AppError(
          "Você não tem permissão para cancelar esta solicitação.",
          403,
        );
      }

      const cancelableStatuses: PrintRequestStatus[] = ["requested", "quoted"];
      if (!cancelableStatuses.includes(request.status)) {
        throw new AppError(
          "Não é possível cancelar uma solicitação que já foi paga ou está em produção.",
          400,
        );
      }

      await request.update({ status: "canceled" }, { transaction });

      return request;
    });

    // Sessão de pagamento aberta deixa de valer.
    if (canceled.stripeSessionId) {
      await expireCheckoutSession(canceled.stripeSessionId);
    }

    return this.getByIdAndUser(id, userId);
  }
}
