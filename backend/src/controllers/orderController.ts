import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { Coupon } from "../models/Coupon";
import { DigitalModel } from "../models/DigitalModel";
import { OrderItem } from "../models/OrdemItem";
import { Order } from "../models/Order";
import { User } from "../models/User";
import { OrderService } from "../services/orderService";
import { requireCouponCode, requireUuid } from "../validation/input";

export class OrderController {
  private readonly orderService: OrderService;

  constructor() {
    this.orderService = new OrderService();
  }

  private getUserId(req: AuthenticatedRequest): string {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado", 401);
    }
    return req.userId;
  }

  private getId(req: AuthenticatedRequest): string {
    const { id } = req.params;
    return requireUuid(id, "Identificador inválido");
  }

  private serialize(order: Order) {
    const items = order.get("items") as OrderItem[] | undefined;

    return {
      id: order.id,
      buyerId: order.buyerId,
      subtotalCents: order.subtotalCents,
      discountCents: order.discountCents,
      coupon: (order.get("coupon") as Coupon | null | undefined)
        ? { code: (order.get("coupon") as Coupon).code }
        : null,
      totalPriceCents: order.totalPriceCents,
      status: order.status,
      items:
        items?.map((item) => {
          const digitalModel = item.get("digitalModel") as
            | DigitalModel
            | undefined;
          const seller = item.get("seller") as User | undefined;

          return {
            id: item.id,
            digitalModelId: item.digitalModelId,
            sellerId: item.sellerId,
            priceCents: item.priceCents,
            digitalModel: {
              id: digitalModel?.id ?? item.digitalModelId,
              title: digitalModel?.title ?? "",
              thumbnailUrl: digitalModel?.thumbnailUrl ?? null,
            },
            seller: {
              id: seller?.id ?? item.sellerId,
              name: seller?.name ?? "",
            },
            createdAt: item.createdAt,
          };
        }) ?? [],
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }

  public createFromCart = async (req: AuthenticatedRequest, res: Response) => {
    const buyerId = this.getUserId(req);
    // Cupom opcional; ausente ou null = sem cupom.
    const couponCode =
      req.body?.couponCode === undefined || req.body.couponCode === null
        ? undefined
        : requireCouponCode(req.body.couponCode, "Cupom inválido.");

    const order = await this.orderService.createFromCart(buyerId, couponCode);

    return res.status(201).json({
      data: this.serialize(order),
    });
  };

  public getMine = async (req: AuthenticatedRequest, res: Response) => {
    const buyerId = this.getUserId(req);
    const orders = await this.orderService.getMine(buyerId);

    return res.status(200).json({
      data: orders.map((order) => this.serialize(order)),
    });
  };

  public getById = async (req: AuthenticatedRequest, res: Response) => {
    const buyerId = this.getUserId(req);
    const id = this.getId(req);

    const order = await this.orderService.getByIdAndBuyer(id, buyerId);

    return res.status(200).json({
      data: this.serialize(order),
    });
  };

  public cancel = async (req: AuthenticatedRequest, res: Response) => {
    const buyerId = this.getUserId(req);
    const id = this.getId(req);

    await this.orderService.cancel(id, buyerId);
    const order = await this.orderService.getByIdAndBuyer(id, buyerId);

    return res.status(200).json({
      data: this.serialize(order),
    });
  };
}
