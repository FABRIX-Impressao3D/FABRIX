import { Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { PrintPaymentService } from "../services/printPaymentService";
import { PrintRequestService } from "../services/printRequestService";
import { PrintRequest, PrintMaterial } from "../models/PrintRequest";
import { DigitalModel } from "../models/DigitalModel";
import { requireUuid } from "../validation/input";
import { parseAddressInput } from "./addressController";
import type { AddressFields } from "../models/Address";

export class PrintRequestController {
  private readonly printRequestService: PrintRequestService;
  private readonly printPaymentService: PrintPaymentService;

  constructor() {
    this.printRequestService = new PrintRequestService();
    this.printPaymentService = new PrintPaymentService();
  }

  // Campo numérico opcional: ausente vale como "não informado", mas um valor
  // de outro tipo é erro (antes era ignorado em silêncio).
  private optionalNumber(value: unknown, label: string): number | undefined {
    if (value === undefined || value === null) {
      return undefined;
    }

    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new AppError(`${label} deve ser um número.`, 400);
    }

    return value;
  }

  private parseSource(digitalModelId: unknown, customFileKey: unknown) {
    return {
      digitalModelId:
        digitalModelId === undefined || digitalModelId === null
          ? null
          : requireUuid(
              digitalModelId,
              "O identificador do modelo digital é inválido.",
            ),
      customFileKey:
        typeof customFileKey === "string" ? customFileKey.trim() : null,
    };
  }

  private parseScale(scalePercent: unknown, targetHeightMm: unknown) {
    return {
      scalePercent: this.optionalNumber(scalePercent, "A escala"),
      targetHeightMm: this.optionalNumber(targetHeightMm, "A altura final"),
    };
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
      shippingTo: request.shippingTo,
      shippingCents: request.shippingCents,
      shippingDays: request.shippingDays,
      shippingRegion: request.shippingRegion,
      // Total a pagar: impressão cotada + frete.
      totalCents:
        request.quotedPriceCents === null
          ? null
          : request.quotedPriceCents + request.shippingCents,
      addressId: request.addressId,
      analysis: request.analysis,
      scalePercent: Number(request.scalePercent),
      finalSizeMm: request.finalSizeMm,
      volumeCm3:
        request.volumeCm3 === null ? null : Number(request.volumeCm3),
      trackingCode: request.trackingCode,
      estimatedPriceCents: request.estimatedPriceCents,
      quotedPriceCents: request.quotedPriceCents,
      operatorNote: request.operatorNote,
      paidAt: request.paidAt,
      refundedAt: request.refundedAt,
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

  public estimate = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const {
      material,
      infillPercentage,
      layerHeightMm,
      quantity,
      digitalModelId,
      customFileKey,
      scalePercent,
      targetHeightMm,
    } = req.body;

    if (typeof material !== "string") {
      throw new AppError("O material de impressão é obrigatório.", 400);
    }

    const hasSource =
      (digitalModelId !== undefined && digitalModelId !== null) ||
      (typeof customFileKey === "string" && customFileKey.trim() !== "");

    // Com arquivo ou modelo, o preço usa o volume (já escalado) da análise.
    const scale = hasSource
      ? this.printRequestService.applyScale(
          await this.printRequestService.resolveSource(
            userId,
            this.parseSource(digitalModelId, customFileKey),
          ),
          this.parseScale(scalePercent, targetHeightMm),
        )
      : null;

    const estimate = this.printRequestService.calculateEstimatedPrice({
      material: material as PrintMaterial,
      infillPercentage: this.optionalNumber(
        infillPercentage,
        "A porcentagem de preenchimento",
      ),
      layerHeightMm: this.optionalNumber(layerHeightMm, "A altura de camada"),
      quantity: this.optionalNumber(quantity, "A quantidade"),
      volumeCm3: scale?.volumeCm3,
    });

    return res.status(200).json({
      data: { ...estimate, scale },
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
      addressId,
      address,
      scalePercent,
      targetHeightMm,
    } = req.body;

    if (typeof material !== "string") {
      throw new AppError("O material de impressão é obrigatório.", 400);
    }

    const hasAddress =
      (address !== undefined && address !== null) ||
      (addressId !== undefined && addressId !== null);

    if (
      !hasAddress &&
      (typeof shippingAddress !== "string" || !shippingAddress.trim())
    ) {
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
      infillPercentage: this.optionalNumber(
        infillPercentage,
        "A porcentagem de preenchimento",
      ),
      layerHeightMm: this.optionalNumber(layerHeightMm, "A altura de camada"),
      quantity: this.optionalNumber(quantity, "A quantidade"),
      notes: typeof notes === "string" ? notes.trim() : null,
      shippingAddress:
        typeof shippingAddress === "string" ? shippingAddress.trim() : null,
      addressId:
        addressId === undefined || addressId === null
          ? null
          : requireUuid(addressId, "O identificador do endereço é inválido."),
      address:
        address === undefined || address === null
          ? null
          : (() => {
              if (typeof address !== "object" || Array.isArray(address)) {
                throw new AppError("O endereço de entrega é inválido.", 400);
              }
              const parsed = parseAddressInput(
                address as Record<string, unknown>,
                false,
              ) as AddressFields;
              return {
                ...parsed,
                phone: parsed.phone ?? null,
                complement: parsed.complement ?? null,
              };
            })(),
      ...this.parseScale(scalePercent, targetHeightMm),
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

  public createCheckoutSession = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const userId = this.getUserId(req);
    const id = this.getId(req);

    const session = await this.printPaymentService.createCheckoutSession(
      userId,
      id,
    );

    return res.status(200).json({ data: session });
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
