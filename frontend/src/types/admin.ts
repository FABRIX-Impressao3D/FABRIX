import type { ReportReason } from "./social";
import type { PrintMaterial, PrintRequestStatus } from "./print";
import type { ModelStatus, SellerModel } from "./seller";

export type ReportStatus = "pending" | "reviewed" | "dismissed";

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
  | ({ type: "model" } & ReportTargetModel);

export type ContentReportDetail = ContentReport & {
  target: ReportTarget | null;
};

export type ReportReviewResult = ContentReport & {
  contentHidden: boolean;
  relatedReportsResolved: number;
};
