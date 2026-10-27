import type { AdminActivity } from "../types/admin";
import { REPORT_REASON_LABELS, type ReportReason } from "../types/social";
import { formatPrice } from "./format";
import { regionName } from "./shippingRegions";
import { describeStatusChange } from "./supportStatus";

// Espelho de AUDIT_ACTIONS (backend/src/services/auditLogService.ts), usado no
// filtro. Cada registro já vem com o próprio `summary` pronto.
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  "seller_application.review_started": "Solicitação de vendedor em análise",
  "seller_application.approved": "Solicitação de vendedor aprovada",
  "seller_application.rejected": "Solicitação de vendedor reprovada",
  "print_request.quoted": "Impressão cotada",
  "print_request.production_started": "Produção da impressão iniciada",
  "print_request.shipped": "Impressão enviada",
  "print_request.delivered": "Impressão entregue",
  "print_request.canceled": "Impressão cancelada pela operação",
  "report.reviewed": "Denúncia resolvida (procedente)",
  "report.dismissed": "Denúncia dispensada",
  "model.approved": "Modelo aprovado",
  "model.rejected": "Modelo reprovado",
  "model.suspended": "Modelo suspenso",
  "model.restored": "Modelo restaurado",
  "seller.revoked": "Autorização de vendedor revogada",
  "seller.restored": "Autorização de vendedor restaurada",
  "user.blocked": "Conta bloqueada",
  "user.unblocked": "Conta desbloqueada",
  "admin.granted": "Acesso de administrador concedido",
  "admin.revoked": "Acesso de administrador removido",
  "payout.created": "Repasse registrado",
  "coupon.created": "Cupom criado",
  "coupon.updated": "Cupom alterado",
  "shipping_rate.updated": "Tarifa de frete alterada",
  "support_request.status_changed": "Chamado de suporte atualizado",
  "queue.assigned": "Item da fila atribuído",
  "queue.released": "Item da fila liberado",
};

const FIELD_LABELS: Record<string, string> = {
  priceCents: "valor",
  deliveryDays: "prazo",
  active: "status",
  type: "tipo",
  value: "desconto",
  minOrderCents: "pedido mínimo",
  maxRedemptions: "limite total",
  maxPerUser: "limite por pessoa",
  startsAt: "início",
  expiresAt: "validade",
};

// metadata é livre (JSON): cada leitura confere o tipo antes de usar.
const text = (value: unknown) =>
  typeof value === "string" && value.trim() ? value : undefined;

const cents = (value: unknown) =>
  typeof value === "number" ? formatPrice(value) : undefined;

const changedFields = (value: unknown) =>
  value && typeof value === "object"
    ? Object.keys(value)
        .map((key) => FIELD_LABELS[key] ?? key)
        .join(", ")
    : "";

const join = (...parts: (string | undefined)[]) =>
  parts.filter(Boolean).join(" • ");

export const activityDetail = ({ action, metadata }: AdminActivity): string => {
  switch (action) {
    case "coupon.created":
      return join(
        text(metadata.code),
        metadata.type === "percent"
          ? `${metadata.value}%`
          : cents(metadata.value),
      );
    case "coupon.updated":
    case "shipping_rate.updated":
      return `Alterou: ${changedFields(metadata.changes) || "nada"}`;
    case "payout.created":
      return join(
        cents(metadata.amountCents),
        typeof metadata.itemCount === "number"
          ? `${metadata.itemCount} vendas`
          : undefined,
      );
    case "print_request.quoted":
      return `Cotação de ${cents(metadata.quotedPriceCents) ?? "—"}`;
    case "print_request.canceled":
      return join(
        text(metadata.reason),
        metadata.refunded ? "valor estornado" : undefined,
      );
    case "report.reviewed":
    case "report.dismissed":
      return REPORT_REASON_LABELS[metadata.reason as ReportReason] ?? "";
    case "queue.assigned":
      return "Responsável definido";
    case "queue.released":
      return "Item devolvido à fila";
    case "support_request.status_changed":
      return join(describeStatusChange(metadata), text(metadata.note));
    default:
      return text(metadata.reason) ?? text(metadata.note) ?? "";
  }
};

const TARGETS: Record<
  string,
  { label: string; to: (entry: AdminActivity) => string }
> = {
  content_report: {
    label: "Denúncia",
    to: (entry) => `/admin/denuncias/${entry.targetId}`,
  },
  seller_application: {
    label: "Solicitação de vendedor",
    to: (entry) => `/admin/vendedores/${entry.targetId}`,
  },
  print_request: {
    label: "Pedido de impressão",
    to: (entry) => `/admin/impressoes/${entry.targetId}`,
  },
  user: {
    label: "Usuário",
    to: (entry) => `/admin/usuarios/${entry.targetId}`,
  },
  digital_model: {
    label: "Modelo digital",
    to: (entry) =>
      `/admin/modelos?status=${text(entry.metadata.to) ?? "pending_review"}`,
  },
  coupon: { label: "Cupom", to: () => "/admin/cupons" },
  shipping_rate: { label: "Frete", to: () => "/admin/frete" },
  payout: { label: "Repasse", to: () => "/admin/repasses" },
  support_request: {
    label: "Chamado de suporte",
    to: (entry) => `/admin/suporte/${entry.targetId}`,
  },
};

export const activityTarget = (entry: AdminActivity) => {
  const info = TARGETS[entry.targetType];
  const { metadata } = entry;

  const title =
    text(metadata.protocol) ??
    text(metadata.code) ??
    (entry.targetType === "shipping_rate"
      ? regionName(text(metadata.region) ?? null)
      : undefined) ??
    (entry.targetId ? `#${entry.targetId.slice(0, 8).toUpperCase()}` : "—");

  return {
    label: info?.label ?? entry.targetType,
    title,
    to: info && entry.targetId ? info.to(entry) : null,
  };
};
