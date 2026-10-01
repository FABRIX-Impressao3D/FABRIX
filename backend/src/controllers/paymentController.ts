import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { Payment, PaymentMethod } from "../models/Payment";
import { PaymentService } from "../services/paymentService";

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

    if (typeof orderId !== "string" || !orderId.trim()) {
      throw new AppError("O identificador do pedido é obrigatório.", 400);
    }

    if (typeof method !== "string" || !method.trim()) {
      throw new AppError("O método de pagamento é obrigatório.", 400);
    }

    const normalizedMethod = method.trim().toLowerCase();
    const validMethods: PaymentMethod[] = ["pix", "credit_card", "boleto"];

    if (!validMethods.includes(normalizedMethod as PaymentMethod)) {
      throw new AppError(
        "O método de pagamento deve ser pix, credit_card ou boleto.",
        400,
      );
    }

    const payment = await this.paymentService.processPayment(buyerId, {
      orderId: orderId.trim(),
      method: normalizedMethod as PaymentMethod,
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
