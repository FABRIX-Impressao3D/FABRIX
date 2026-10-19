import type { PrintRequestStatus } from "../types/print";

type Tone = "blue" | "success" | "warning" | "neutral";

export const printStatusInfo: Record<
  PrintRequestStatus,
  { label: string; tone: Tone }
> = {
  requested: { label: "Aguardando cotação", tone: "warning" },
  quoted: { label: "Aguardando pagamento", tone: "blue" },
  paid: { label: "Pagamento aprovado", tone: "success" },
  in_production: { label: "Em produção", tone: "blue" },
  shipped: { label: "Enviada", tone: "blue" },
  delivered: { label: "Entregue", tone: "success" },
  canceled: { label: "Cancelada", tone: "neutral" },
};

// Ordem do fluxo (cancelada fica de fora).
export const PRINT_FLOW: { status: PrintRequestStatus; label: string }[] = [
  { status: "requested", label: "Recebida" },
  { status: "quoted", label: "Cotada" },
  { status: "paid", label: "Paga" },
  { status: "in_production", label: "Em produção" },
  { status: "shipped", label: "Enviada" },
  { status: "delivered", label: "Entregue" },
];

export const isPrintInProgress = (status: PrintRequestStatus): boolean =>
  status !== "delivered" && status !== "canceled";
