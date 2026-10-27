import type { ReportReason } from "./social";
import type { MeshAnalysis, PrintMaterial, PrintRequestStatus } from "./print";
import type { ModelStatus, Payout, PixKeyType, SellerModel } from "./seller";
import type { ApplicationStatus } from "./sellerApplication";

export type ReportStatus = "pending" | "reviewed" | "dismissed";

export type ContentReport = {
  id: string;
  targetType: "comment" | "message" | "model";
  targetId: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  reporter?: { id: string; name: string };
  // Só na lista (GET /api/reports): resumo do conteúdo denunciado.
  target?: ReportTarget | null;
  reviewedBy: { id: string; name: string } | null;
  reviewedAt: string | null;
  resolutionNote: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminPrintRequest = {
  id: string;
  status: PrintRequestStatus;
  user: { id: string; name?: string; email?: string };
  digitalModel: {
    id: string;
    title: string;
    thumbnailUrl: string | null;
  } | null;
  hasCustomFile: boolean;
  material: PrintMaterial;
  color: string;
  infillPercentage: number;
  layerHeightMm: number;
  quantity: number;
  notes: string | null;
  shippingAddress: string;
  trackingCode: string | null;
  estimatedPriceCents: number;
  quotedPriceCents: number | null;
  shippingCents: number;
  shippingDays: number | null;
  shippingRegion: string | null;
  operatorNote: string | null;
  paidAt: string | null;
  refundedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminModel = Omit<SellerModel, "seller"> & {
  seller: {
    id: string;
    name: string;
    email: string;
    sellerAuthorized: boolean;
  } | null;
  // Só na lista e no detalhe da moderação.
  reviewedByName?: string | null;
};

export type ModerationStatus =
  | "pending_review"
  | "published"
  | "rejected"
  | "suspended";

export type ModerationCounts = Record<ModerationStatus, number>;

export type ModerationSummary = {
  publishedThisMonth: number;
  overdue: number;
  overdueHours: number;
};

export type AdminModelDetail = AdminModel & {
  file: {
    originalName: string;
    sizeBytes: number;
    analysis: MeshAnalysis | null;
  } | null;
  creator: {
    storeName: string | null;
    sellerSince: string | null;
    publishedCount: number;
    upheldReports: number;
  };
  history: {
    id: string;
    at: string;
    summary: string;
    actor: string | null;
    note: string | null;
  }[];
};

export type ReportCommentStatus = "active" | "hidden" | "deleted";

export type ReportTargetModel = {
  id: string;
  title: string;
  status: ModelStatus;
  thumbnailUrl: string | null;
  seller: { id: string; name: string } | null;
};

export type ReportTarget =
  | {
      type: "comment";
      id: string;
      body: string;
      status: ReportCommentStatus;
      createdAt: string;
      author: { id: string; name: string } | null;
      digitalModel: ReportTargetModel | null;
    }
  | ({ type: "model" } & ReportTargetModel)
  | {
      // Denúncia de conversa: a última mensagem da outra pessoa.
      type: "message";
      id: string;
      conversationId: string;
      body: string;
      createdAt: string;
      deleted: boolean;
      sender: { id: string; name: string } | null;
      // Só no detalhe: mensagens da conversa até a denunciada.
      context?: ReportMessageContext[];
    };

export type ReportMessageContext = {
  id: string;
  body: string;
  createdAt: string;
  deleted: boolean;
  sender: { id: string; name: string } | null;
  reported: boolean;
};

export type ContentReportDetail = ContentReport & {
  target: ReportTarget | null;
};

export type ReportReviewResult = ContentReport & {
  contentHidden: boolean;
  relatedReportsResolved: number;
};

export type AdminUserRole = "buyer" | "applicant" | "seller" | "admin";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  sellerAuthorized: boolean;
  isAdmin: boolean;
  blockedAt: string | null;
  blockedReason: string | null;
  createdAt: string;
  hasPendingApplication: boolean;
  hasApprovedApplication: boolean;
};

export type ModerationEventType =
  | "seller_revoked"
  | "seller_restored"
  | "admin_granted"
  | "admin_revoked"
  | "model_approved"
  | "model_rejected"
  | "model_suspended"
  | "model_restored"
  | "comment_hidden";

export type ModerationEvent = {
  id: string;
  type: ModerationEventType;
  data: { title?: string; reason?: string | null };
  actor: { id: string; name: string } | null;
  createdAt: string;
};

export type AdminUserDetail = AdminUser & {
  sellerApplication: {
    id: string;
    storeName: string;
    status: ApplicationStatus;
    createdAt: string;
  } | null;
  recentModels: {
    id: string;
    title: string;
    status: ModelStatus;
    createdAt: string;
  }[];
  modelCounts: Partial<Record<ModelStatus, number>>;
  activity: {
    paidOrders: number;
    printRequests: number;
    reportsMade: number;
    reportsReceived: number;
    hiddenComments: number;
  };
  moderationHistory: ModerationEvent[];
};

export type PayoutSummaryRow = {
  sellerId: string;
  name: string;
  email: string;
  pixKeyType: PixKeyType | null;
  pixKey: string | null;
  availableCents: number;
  pendingCents: number;
};

export type PayoutStats = {
  availableCents: number;
  pendingCents: number;
  nextReleaseAt: string | null;
  sellersWithBalance: number;
  sellersWithoutPix: number;
  paidThisMonthCents: number;
  paidThisMonthCount: number;
};

export type PayoutSellerDetail = {
  seller: { id: string; name: string; email: string };
  pix: { type: PixKeyType; key: string } | null;
  availableCents: number;
  pendingCents: number;
  nextReleaseAt: string | null;
  orderCount: number;
  commissionBps: number;
  items: {
    id: string;
    orderId: string;
    title: string;
    earningCents: number;
    availableAt: string;
  }[];
  history: {
    id: string;
    amountCents: number;
    paidAt: string;
    paidByName: string | null;
  }[];
};

export type AdminPayout = Payout & {
  sellerId: string;
  seller: { id: string; name: string; email: string } | null;
};
// Prioridade calculada no backend (vencido = alta; >= 75% do prazo = prazo).
export type QueuePriority = "high" | "deadline" | "normal";

type QueueItemMeta = {
  priority: QueuePriority;
  dueAt: string;
  assignee: { id: string; name: string } | null;
};

export type QueueTargetType =
  | "seller_application"
  | "content_report"
  | "print_request";

// GET /api/admin/overview: totais calculados no banco e as 3 pendências mais
// urgentes de cada fila (prioridade e depois o mais antigo).
export type AdminOverviewData = {
  applications: {
    total: number;
    items: (QueueItemMeta & {
      id: string;
      protocol: string | null;
      storeName: string | null;
      createdAt: string;
      user: { id: string; name: string } | null;
    })[];
  };
  reports: {
    total: number;
    items: (QueueItemMeta & {
      id: string;
      targetType: ContentReport["targetType"];
      reason: ReportReason;
      createdAt: string;
    })[];
  };
  prints: {
    byStatus: Record<string, number>;
    items: (QueueItemMeta & {
      id: string;
      quantity: number;
      createdAt: string;
      digitalModel: { id: string; title: string } | null;
    })[];
  };
  models: {
    total: number;
    items: {
      id: string;
      title: string;
      createdAt: string;
      seller: { id: string; name: string } | null;
    }[];
  };
  users: { total: number; sellers: number; admins: number };
};

// GET /api/admin/activity: histórico de ações dos administradores.
export type AdminActivity = {
  id: string;
  action: string;
  summary: string;
  actor: { id: string; name: string } | null;
  targetType: string;
  targetId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type CouponType = "percent" | "fixed";

// Corpo de criação/edição (o código só vai na criação).
export type CouponPayload = {
  type: CouponType;
  // Percentual (1–100) ou centavos, conforme o tipo.
  value: number;
  minOrderCents: number;
  maxRedemptions: number | null;
  maxPerUser: number;
  startsAt: string | null;
  expiresAt: string | null;
  active: boolean;
};

export type AdminCoupon = CouponPayload & {
  id: string;
  code: string;
  used: number;
  discountCents: number;
  createdAt: string;
  updatedAt: string;
};

export type ShippingRegion = "N" | "NE" | "CO" | "SE" | "S";

export type ShippingRate = {
  region: ShippingRegion;
  priceCents: number;
  deliveryDays: number;
  active: boolean;
};
