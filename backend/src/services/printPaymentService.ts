import { sequelize } from "../config/database";
import { env } from "../config/env";
import { stripe } from "../config/stripe";
import { AppError } from "../errors/AppError";
import { DigitalModel } from "../models/DigitalModel";
import { PrintRequest } from "../models/PrintRequest";
import { User } from "../models/User";
import { NotificationService } from "./notificationService";
import {
  expireCheckoutSession,
  logStripeEvent,
  refundPaymentIntent,
} from "./stripeHelpers";
import Stripe from "stripe";

// O Stripe exige no mínimo 30 minutos de validade para a sessão.
const CHECKOUT_SESSION_TTL_SECONDS = 31 * 60;
const MIN_CHARGE_CENTS = 50;

export interface PrintCheckoutResult {
  url: string | null;
  expiresAt: Date;
}

export class PrintPaymentService {
  private readonly notificationService = new NotificationService();

  // Gera (ou reaproveita) a sessão de pagamento de uma solicitação cotada.
  public async createCheckoutSession(
    userId: string,
    printRequestId: string,
  ): Promise<PrintCheckoutResult> {
    return sequelize.transaction(async (transaction) => {
      const request = await PrintRequest.findByPk(printRequestId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!request) {
        throw new AppError("Solicitação de impressão não encontrada.", 404);
      }

      if (request.userId !== userId) {
        throw new AppError(
          "Você não tem permissão para pagar esta solicitação.",
          403,
        );
      }

      if (request.status === "requested") {
        throw new AppError(
          "Aguarde a cotação da equipe para realizar o pagamento.",
          409,
        );
      }

      if (request.status !== "quoted") {
        throw new AppError(
          "Esta solicitação não está aguardando pagamento.",
          409,
        );
      }

      const priceCents = request.quotedPriceCents;

      if (priceCents === null || priceCents < MIN_CHARGE_CENTS) {
        throw new AppError(
          "A cotação desta solicitação é inválida. Aguarde uma nova cotação.",
          409,
        );
      }

      // Já existe uma sessão aberta: reaproveita.
      if (request.stripeSessionId) {
        const existing = await stripe.checkout.sessions.retrieve(
          request.stripeSessionId,
        );

        if (existing.status === "open" && existing.url) {
          return {
            url: existing.url,
            expiresAt: new Date(existing.expires_at * 1000),
          };
        }

        if (existing.status === "complete") {
          throw new AppError(
            "Seu pagamento está sendo processado. Aguarde a confirmação.",
            409,
          );
        }
      }

      const [buyer, digitalModel] = await Promise.all([
        User.findByPk(userId, { attributes: ["email"], transaction }),
        request.digitalModelId
          ? DigitalModel.findByPk(request.digitalModelId, {
              attributes: ["title"],
              transaction,
            })
          : Promise.resolve(null),
      ]);

      const subject = digitalModel?.title ?? "arquivo próprio";

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        locale: "pt-BR",
        allowed_payment_method_types: env.stripe
          .paymentMethods as Stripe.Checkout.SessionCreateParams.AllowedPaymentMethodType[],
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "brl",
              // Preço definido pela operação, nunca o do cliente.
              unit_amount: priceCents,
              product_data: {
                name: `Impressão 3D: ${subject} (${request.material.toUpperCase()}, ${request.quantity}x)`,
              },
            },
          },
          // Frete congelado na criação do pedido, em linha própria.
          ...(request.shippingCents > 0
            ? [
                {
                  quantity: 1,
                  price_data: {
                    currency: "brl",
                    unit_amount: request.shippingCents,
                    product_data: {
                      name: `Frete${request.shippingRegion ? ` (região ${request.shippingRegion})` : ""}`,
                    },
                  },
                },
              ]
            : []),
        ],
        client_reference_id: request.id,
        metadata: { printRequestId: request.id },
        customer_email: buyer?.email,
        expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_SESSION_TTL_SECONDS,
        success_url: `${env.frontendUrl}/impressoes/${request.id}/sucesso?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.frontendUrl}/impressoes/${request.id}`,
      });

      await request.update({ stripeSessionId: session.id }, { transaction });

      return {
        url: session.url,
        expiresAt: new Date(session.expires_at * 1000),
      };
    });
  }

  // checkout.session.completed e checkout.session.async_payment_succeeded.
  // Seguro para rodar várias vezes com a mesma sessão.
  public async confirmCheckoutSession(sessionId: string): Promise<void> {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["payment_intent"],
    });

    // Boleto/Pix: a sessão termina antes do dinheiro entrar.
    if (session.payment_status === "unpaid") {
      return;
    }

    const printRequestId = session.metadata?.printRequestId;

    if (!printRequestId) {
      logStripeEvent("error", "print_session_without_request", { sessionId });
      return;
    }

    const paymentIntent =
      typeof session.payment_intent === "object" ? session.payment_intent : null;
    const intentId = paymentIntent?.id ?? null;

    const outcome = await sequelize.transaction(async (transaction) => {
      const request = await PrintRequest.findByPk(printRequestId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!request) {
        logStripeEvent("error", "print_request_not_found", {
          sessionId,
          printRequestId,
        });
        return { refundIntentId: null, paid: null as PrintRequest | null };
      }

      if (request.status === "paid" || request.paidAt) {
        // Evento repetido do mesmo pagamento: nada a fazer.
        // Outro pagamento para algo já pago: estorna.
        const isOtherPayment =
          intentId !== null && request.stripePaymentIntentId !== intentId;

        return {
          refundIntentId: isOtherPayment ? intentId : null,
          paid: null as PrintRequest | null,
        };
      }

      if (request.status !== "quoted") {
        // Cancelada (ou recotada) enquanto o cliente pagava: devolve o dinheiro.
        return { refundIntentId: intentId, paid: null as PrintRequest | null };
      }

      const expectedTotal =
        (request.quotedPriceCents ?? 0) + request.shippingCents;

      if ((session.amount_total ?? 0) !== expectedTotal) {
        logStripeEvent("error", "print_amount_mismatch", {
          sessionId,
          printRequestId,
          expected: expectedTotal,
          received: session.amount_total,
        });
        return { refundIntentId: null, paid: null as PrintRequest | null };
      }

      await request.update(
        {
          status: "paid",
          paidAt: new Date(),
          stripeSessionId: session.id,
          stripePaymentIntentId: intentId,
        },
        { transaction },
      );

      return { refundIntentId: null, paid: request };
    });

    if (outcome.refundIntentId) {
      await refundPaymentIntent(outcome.refundIntentId, {
        printRequestId,
        sessionId,
      });
    }

    if (outcome.paid) {
      logStripeEvent("info", "print_request_paid", {
        printRequestId,
        sessionId,
      });

      await this.notificationService.create({
        recipientId: outcome.paid.userId,
        actorId: null,
        type: "print_request_updated",
        entityType: "print_request",
        entityId: outcome.paid.id,
        data: { status: "paid" },
      });
    }
  }

  // checkout.session.expired e checkout.session.async_payment_failed:
  // solta a sessão para o cliente poder gerar outra.
  public async releaseSession(sessionId: string): Promise<void> {
    await PrintRequest.update(
      { stripeSessionId: null },
      { where: { stripeSessionId: sessionId, status: "quoted" } },
    );
  }

  // Usado pela operação ao recotar/cancelar uma solicitação com sessão aberta.
  public async expireOpenSession(sessionId: string | null): Promise<void> {
    if (sessionId) {
      await expireCheckoutSession(sessionId);
    }
  }
}
