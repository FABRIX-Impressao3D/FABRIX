import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { Payment } from "../models/Payment";
import { env } from "../config/env";
import { PaymentService } from "../services/paymentService";
import { requireUuid } from "../validation/input";

export class PaymentController {
  private readonly paymentService: PaymentService;

  constructor() {
    this.paymentService = new PaymentService();
  }

  private getUserId(req: AuthenticatedRequest): string {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }
    return req.userId;
  }

  protected serialize(payment: Payment) {
    return {
      id: payment.id,
      orderId: payment.orderId,
      amountCents: payment.amountCents,
      method: payment.method,
      status: payment.status,
      transactionId: payment.transactionId,
      paidAt: payment.paidAt,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
    };
  }

  public createCheckoutSession = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const buyerId = this.getUserId(req);

    const orderId = requireUuid(
      req.body.orderId,
      "O identificador do pedido é obrigatório.",
    );

    const result = await this.paymentService.createCheckoutSession(
      buyerId,
      orderId,
    );

    return res.status(200).json({ data: result });
  };

  // O que o front pode prometer ao comprador (ex.: parcelamento no cartão).
  public getOptions = async (_req: AuthenticatedRequest, res: Response) => {
    return res.status(200).json({
      data: {
        installmentsEnabled:
          env.stripe.installmentsEnabled &&
          (env.stripe.paymentMethods as string[]).includes("card"),
      },
    });
  };

  public getPaymentByOrder = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const buyerId = this.getUserId(req);
    const { orderId } = req.params;

    const normalizedOrderId = requireUuid(
      orderId,
      "Identificador do pedido inválido.",
    );

    const payment = await this.paymentService.getPaymentByOrderId(
      buyerId,
      normalizedOrderId,
    );

    return res.status(200).json({
      data: this.serialize(payment),
    });
  };
}
