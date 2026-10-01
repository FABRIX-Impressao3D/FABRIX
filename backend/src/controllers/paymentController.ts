import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { Payment, PaymentMethod } from "../models/Payment";
import { PaymentService } from "../services/paymentService";
import {
  requireEnumValue,
  requireTrimmedString,
} from "../validation/input";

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

  public processPayment = async (req: AuthenticatedRequest, res: Response) => {
    const buyerId = this.getUserId(req);
    const { orderId, method } = req.body;

    const validMethods: PaymentMethod[] = ["pix", "credit_card", "boleto"];
    const normalizedOrderId = requireTrimmedString(
      orderId,
      "O identificador do pedido é obrigatório.",
    );
    const normalizedMethod = requireEnumValue(
      method,
      validMethods,
      "O método de pagamento deve ser pix, credit_card ou boleto.",
    );

    const payment = await this.paymentService.processPayment(buyerId, {
      orderId: normalizedOrderId,
      method: normalizedMethod,
    });

    return res.status(200).json({
      data: this.serialize(payment),
    });
  };

  public getPaymentByOrder = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const buyerId = this.getUserId(req);
    const { orderId } = req.params;

    if (typeof orderId !== "string" || !orderId.trim()) {
      throw new AppError("Identificador do pedido inválido.", 400);
    }

    const payment = await this.paymentService.getPaymentByOrderId(
      buyerId,
      orderId.trim(),
    );

    return res.status(200).json({
      data: this.serialize(payment),
    });
  };
}
