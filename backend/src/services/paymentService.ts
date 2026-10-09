import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { Order } from "../models/Order";
import { Payment, PaymentMethod } from "../models/Payment";
import { BaseService } from "./baseService";
import { OrderService } from "./orderService";

export interface ProcessPaymentData {
  orderId: string;
  method: PaymentMethod;
}

export class PaymentService extends BaseService<Payment> {
  constructor() {
    super(Payment);
  }

  public async processPayment(
    buyerId: string,
    data: ProcessPaymentData,
  ): Promise<Payment> {
    const validMethods: PaymentMethod[] = ["pix", "credit_card", "boleto"];

    if (!validMethods.includes(data.method)) {
      throw new AppError("Método de pagamento inválido.", 400);
    }

    return sequelize.transaction(async (transaction) => {
      // Trava o pedido: pagamentos simultâneos do mesmo pedido ficam em fila,
      // então não há mais violação do unique de payments.order_id (500).
      const order = await Order.findByPk(data.orderId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!order) {
        throw new AppError("Pedido não encontrado.", 404);
      }

      if (order.buyerId !== buyerId) {
        throw new AppError(
          "Você não tem permissão para realizar o pagamento deste pedido.",
          403,
        );
      }

      if (order.status === "canceled") {
        throw new AppError("Este pedido está cancelado.", 400);
      }

      if (order.status === "pending_payment") {
        await new OrderService().assertItemsAvailable(order.id, transaction);
      }

      // simulação de geração de id de transação de gateway
      const transactionId = `TX-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

      let payment = await this.model.findOne({
        where: { orderId: order.id },
        transaction,
      });

      if (payment) {
        if (payment.status === "paid" && order.status === "paid") {
          return payment;
        }

        await payment.update(
          {
            amountCents: order.totalPriceCents,
            method: data.method,
            status: "paid",
            transactionId,
            paidAt: new Date(),
          },
          { transaction },
        );
      } else {
        payment = await this.model.create(
          {
            orderId: order.id,
            amountCents: order.totalPriceCents,
            method: data.method,
            status: "paid",
            transactionId,
            paidAt: new Date(),
          },
          { transaction },
        );
      }

      await order.update(
        {
          status: "paid",
        },
        { transaction },
      );

      await payment.reload({
        include: [
          {
            model: Order,
            as: "order",
          },
        ],
        transaction,
      });

      return payment;
    });
  }

  public async getPaymentByOrderId(
    buyerId: string,
    orderId: string,
  ): Promise<Payment> {
    const order = await Order.findByPk(orderId);

    if (!order) {
      throw new AppError("Pedido não encontrado.", 404);
    }

    if (order.buyerId !== buyerId) {
      throw new AppError(
        "Você não tem permissão para visualizar o pagamento deste pedido.",
        403,
      );
    }

    const payment = await this.model.findOne({
      where: { orderId },
      include: [
        {
          model: Order,
          as: "order",
        },
      ],
    });

    if (!payment) {
      throw new AppError("Nenhum pagamento registrado para este pedido.", 404);
    }

    return payment;
  }
}
