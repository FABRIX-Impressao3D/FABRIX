import { Request, Response } from "express";
import Stripe from "stripe";
import { env } from "../config/env";
import { stripe } from "../config/stripe";
import { AppError } from "../errors/AppError";
import { PaymentService } from "../services/paymentService";
import { PrintPaymentService } from "../services/printPaymentService";

export class StripeWebhookController {
  private readonly paymentService = new PaymentService();
  private readonly printPaymentService = new PrintPaymentService();

  public handle = async (req: Request, res: Response) => {
    const signature = req.headers["stripe-signature"];

    if (typeof signature !== "string") {
      throw new AppError("Assinatura do webhook ausente.", 400);
    }

    let event: Stripe.Event;

    try {
      // req.body é um Buffer (express.raw): a assinatura exige o corpo original.
      event = stripe.webhooks.constructEvent(
        req.body,
        signature,
        env.stripe.webhookSecret,
      );
    } catch {
      throw new AppError("Assinatura do webhook inválida.", 400);
    }

    const session = event.data.object as Stripe.Checkout.Session;

    // Duas coisas são pagas pelo mesmo webhook: pedidos de compra e
    // solicitações de impressão. A sessão diz qual é pelo metadata.
    const isPrintRequest = Boolean(session.metadata?.printRequestId);

    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        if (isPrintRequest) {
          await this.printPaymentService.confirmCheckoutSession(session.id);
        } else {
          await this.paymentService.confirmCheckoutSession(session.id);
        }
        break;
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired":
        if (isPrintRequest) {
          await this.printPaymentService.releaseSession(session.id);
        } else {
          await this.paymentService.markSessionFailed(session.id);
        }
        break;
      default:
        break;
    }

    // Erros acima viram 500 e o Stripe tenta de novo: é o comportamento certo.
    return res.status(200).json({ received: true });
  };
}
