import { stripe } from "../config/stripe";
import { Payment } from "../models/Payment";

// Expira as sessões abertas no Stripe de pedidos que acabaram de ser
// cancelados, para ninguém conseguir pagar um pedido cancelado.
// É "melhor esforço": se falhar, o webhook estorna o pagamento mesmo assim.
export const expireCheckoutSessionsForOrders = async (
  orderIds: string[],
): Promise<void> => {
  if (orderIds.length === 0) {
    return;
  }

  const payments = await Payment.findAll({
    where: { orderId: orderIds, status: "pending" },
  });

  for (const payment of payments) {
    if (!payment.stripeSessionId) {
      continue;
    }

    try {
      await stripe.checkout.sessions.expire(payment.stripeSessionId);
    } catch (error) {
      console.error(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: "warn",
          event: "checkout_session_expire_failed",
          orderId: payment.orderId,
          error: error instanceof Error ? error.message : error,
        }),
      );
    }
  }
};
