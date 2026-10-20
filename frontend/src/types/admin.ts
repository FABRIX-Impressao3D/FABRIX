import type { ReportReason } from "./social";
import type { PrintMaterial, PrintRequestStatus } from "./print";
import type { SellerModel } from "./seller";

export type ReportStatus = "pending" | "reviewed" | "dismissed";

// Resumo do conteúdo denunciado (null: apagado ou mensagem de chat, que é privada).
export type ReportTarget =
  | {
      type: "comment";
      id: string;
      body: string;
      status: "active" | "hidden" | "deleted";
      createdAt: string;
      author: { id: string; name: string } | null;
      model: { id: string; title: string } | null;
    }
  | {
      type: "model";
      id: string;
      title: string;
      status: string;
      thumbnailUrl: string | null;
      priceCents: number;
      seller: { id: string; name: string } | null;
    };

export type ContentReport = {
  id: string;
  targetType: "comment" | "message" | "model";
  targetId: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  reporter?: { id: string; name: string };
  reviewedBy: { id: string; name: string } | null;
  reviewedAt: string | null;
  resolutionNote: string | null;
  // Só na lista e no detalhe do admin.
  target?: ReportTarget | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminPrintRequest = {
  id: string;
  status: PrintRequestStatus;
  user: { id: string; name?: string; email?: string };
  digitalModel: { id: string; title: string } | null;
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
};

// GET /api/admin/overview: totais calculados no banco e as 3 pendências mais
// antigas de cada fila.
export type AdminOverviewData = {
  applications: {
    total: number;
    items: {
      id: string;
      protocol: string | null;
      storeName: string | null;
      createdAt: string;
      user: { id: string; name: string } | null;
    }[];
  };
  reports: {
    total: number;
    items: {
      id: string;
      targetType: ContentReport["targetType"];
      reason: ReportReason;
      createdAt: string;
    }[];
  };
  prints: {
    byStatus: Record<string, number>;
    items: {
      id: string;
      quantity: number;
      createdAt: string;
      digitalModel: { id: string; title: string } | null;
    }[];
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
