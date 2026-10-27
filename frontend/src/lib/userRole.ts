import type {
  AdminUser,
  AdminUserRole,
  ModerationEventType,
} from "../types/admin";

type Tone = "blue" | "success" | "warning" | "neutral";

export const USER_ROLE_FILTERS: Record<AdminUserRole, string> = {
  buyer: "Só compradores",
  applicant: "Solicitantes",
  seller: "Vendedores",
  admin: "Administradores",
};

export const userRoleLabel = (user: AdminUser): string => {
  const roles = ["Comprador"];
  if (user.sellerAuthorized) roles.push("vendedor");
  else if (user.hasPendingApplication) roles.push("solicitante");
  if (user.isAdmin) roles.push("admin");
  return roles.join(" / ");
};

// Não existe bloqueio de conta: o único acesso que a equipe retira é o de venda.
export const userAccessInfo = (
  user: AdminUser,
): { label: string; tone: Tone } =>
  !user.sellerAuthorized && user.hasApprovedApplication
    ? { label: "Venda revogada", tone: "warning" }
    : { label: "Ativo", tone: "success" };

export const MODERATION_EVENT_LABELS: Record<ModerationEventType, string> = {
  seller_revoked: "Acesso de vendedor revogado",
  seller_restored: "Acesso de vendedor restaurado",
  admin_granted: "Acesso de administrador concedido",
  admin_revoked: "Acesso de administrador removido",
  model_approved: "Modelo aprovado",
  model_rejected: "Modelo recusado",
  model_suspended: "Modelo suspenso",
  model_restored: "Modelo restaurado",
  comment_hidden: "Comentário ocultado",
};
