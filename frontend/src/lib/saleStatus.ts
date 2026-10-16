import type { SaleStatus } from "../types/seller";

export const saleStatusInfo: Record<
  SaleStatus,
  { label: string; tone: "success" | "warning" | "blue" }
> = {
  pending: { label: "A liberar", tone: "warning" },
  available: { label: "Disponível", tone: "success" },
  paid_out: { label: "Repassado", tone: "blue" },
};