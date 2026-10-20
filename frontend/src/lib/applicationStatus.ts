import type { ApplicationStatus } from "../types/sellerApplication";

export const applicationStatusInfo: Record<
  ApplicationStatus,
  { label: string; tone: "blue" | "success" | "warning" }
> = {
  draft: { label: "Rascunho", tone: "blue" },
  pending: { label: "Aguardando análise", tone: "blue" },
  approved: { label: "Aprovada", tone: "success" },
  rejected: { label: "Precisa de ajustes", tone: "warning" },
};
