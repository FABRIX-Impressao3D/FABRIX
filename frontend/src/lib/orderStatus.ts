import type { OrderStatus } from "../types/order";

type Tone = "blue" | "success" | "warning" | "neutral";

export const orderStatusInfo: Record<
  OrderStatus,
  { label: string; tone: Tone }
> = {
  paid: { label: "Disponível", tone: "success" },
  pending_payment: { label: "Aguardando pagamento", tone: "warning" },
  canceled: { label: "Cancelado", tone: "neutral" },
};
