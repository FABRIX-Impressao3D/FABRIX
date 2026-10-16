import type { DigitalModel } from "./catalog";

export type ModelStatus =
  | "draft"
  | "pending_review"
  | "published"
  | "rejected"
  | "suspended"
  | "archived";

export type SellerModel = Omit<DigitalModel, "status"> & {
  status: ModelStatus;
  fileKey: string;
  reviewNote: string | null;
  reviewedAt: string | null;
};

export type SellerBalance = {
  availableCents: number;
  pendingCents: number;
  paidOutCents: number;
  totalEarnedCents: number;
};

export type SaleStatus = "pending" | "available" | "paid_out";

export type Sale = {
  id: string;
  digitalModel: { id: string; title: string };
  priceCents: number;
  commissionBps: number;
  platformFeeCents: number;
  sellerEarningCents: number;
  soldAt: string | null;
  availableAt: string | null;
  status: SaleStatus;
};

export type ModelPayload = {
  title: string;
  description: string;
  priceCents: number;
  categoryIds: string[];
  fileKey?: string;
  thumbnailKey?: string;
};

export type PixKeyType = "cpf" | "cnpj" | "email" | "phone" | "random";

export type PayoutSettings = { pixKeyType: PixKeyType; pixKey: string };

export type Payout = {
  id: string;
  amountCents: number;
  itemCount: number;
  pixKeyType: PixKeyType;
  pixKey: string;
  note: string | null;
  paidAt: string;
};
