export type ApplicationStatus = "pending" | "approved" | "rejected";

export type SellerApplication = {
  id: string;
  userId: string;
  storeName: string;
  bio: string;
  portfolioUrl: string | null;
  status: ApplicationStatus;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApplicationPayload = {
  storeName: string;
  bio: string;
  portfolioUrl?: string;
};