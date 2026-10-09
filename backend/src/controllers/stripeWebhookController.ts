import { Request, Response } from "express";
import Stripe from "stripe";
import { env } from "../config/env";
import { stripe } from "../config/stripe";
import { AppError } from "../errors/AppError";
import { PaymentService } from "../services/paymentService";

export class StripeWebhookController {
  private readonly paymentService = new PaymentService();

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

    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await this.paymentService.confirmCheckoutSession(session.id);
        break;
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired":
        await this.paymentService.markSessionFailed(session.id);
        break;
      default:
        break;
    }

    // Erros acima viram 500 e o Stripe tenta de novo: é o comportamento certo.
    return res.status(200).json({ received: true });
  };
}
