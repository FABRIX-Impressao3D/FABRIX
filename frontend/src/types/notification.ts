export type NotificationType =
  | "new_follower"
  | "new_comment"
  | "new_message"
  | "report_reviewed"
  | "comment_hidden"
  | "model_approved"
  | "model_rejected"
  | "model_suspended"
  | "model_restored"
  | "seller_revoked"
  | "seller_restored"
  | "admin_granted"
  | "admin_revoked"
  | "payout_registered"
  | "print_request_updated"
  | "seller_application_approved"
  | "seller_application_rejected";

export type NotificationCategory = "social" | "prints" | "reports" | "store";

export type AppNotification = {
  id: string;
  type: NotificationType;
  entityType: string;
  entityId: string;
  // Varia por tipo (título, motivo, status, protocolo...): ler com cuidado.
  data: Record<string, unknown>;
  actor: { id: string; name: string } | null;
  readAt: string | null;
  createdAt: string;
};
