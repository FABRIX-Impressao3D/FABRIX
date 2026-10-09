import { stripe } from "../config/stripe";

const logStripeEvent = (
  level: "info" | "warn" | "error",
  event: string,
  details: Record<string, unknown>,
) => {
  const line = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    event,
    ...details,
  });

  if (level === "info") {
    console.log(line);
  } else {
    console.error(line);
  }
};

// Estorna um pagamento do Stripe. Retorna false (e registra em log) se não
// conseguir: por exemplo, boleto não pode ser estornado pelo Stripe e
// precisa de tratamento manual.
export const refundPaymentIntent = async (
  paymentIntentId: string,
  reference: Record<string, unknown>,
): Promise<boolean> => {
  try {
    await stripe.refunds.create(
      { payment_intent: paymentIntentId },
      { idempotencyKey: `refund-${paymentIntentId}` },
    );

    logStripeEvent("warn", "payment_refunded", { paymentIntentId, ...reference });

    return true;
  } catch (error) {
    logStripeEvent("error", "payment_refund_failed", {
      paymentIntentId,
      ...reference,
      error: error instanceof Error ? error.message : error,
    });

    return false;
  }
};

// Expira uma sessão aberta do Checkout, para ninguém pagar algo que acabou de
// ser cancelado ou re-cotado. "Melhor esforço": se falhar, o webhook cobre o
// caso (estorna o pagamento recebido para um item que não está mais à venda).
export const expireCheckoutSession = async (
  sessionId: string,
): Promise<void> => {
  try {
    await stripe.checkout.sessions.expire(sessionId);
  } catch (error) {
    logStripeEvent("warn", "checkout_session_expire_failed", {
      sessionId,
      error: error instanceof Error ? error.message : error,
    });
  }
};

export { logStripeEvent };
