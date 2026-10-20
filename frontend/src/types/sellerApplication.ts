export type ApplicationStatus = "draft" | "pending" | "approved" | "rejected";

export type ApplicationEventType =
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected"
  | "resubmitted";

export type ApplicationEvent = {
  id: string;
  type: ApplicationEventType;
  note: string | null;
  createdAt: string;
};

export type PortfolioFile = {
  fileKey: string;
  originalName: string;
  contentType: string;
  sizeBytes: number;
  downloadUrl?: string;
};

export type SellerApplication = {
  id: string;
  userId: string;
  // Gerado ao enviar; nulo no rascunho.
  protocol: string | null;
  storeName: string | null;
  bio: string | null;
  portfolioUrl: string | null;
  document: string | null;
  city: string | null;
  experience: string | null;
  materials: string[];
  capacity: string | null;
  portfolioFiles: PortfolioFile[];
  status: ApplicationStatus;
  rejectionReason: string | null;
  submittedAt: string | null;
  user?: { id: string; name: string; email: string; sellerAuthorized: boolean };
  reviewedAt: string | null;
  events: ApplicationEvent[];
  createdAt: string;
  updatedAt: string;
};

// Todos opcionais: o rascunho pode ser parcial. null limpa o campo.
export type ApplicationPayload = {
  storeName?: string | null;
  bio?: string | null;
  portfolioUrl?: string | null;
  document?: string | null;
  city?: string | null;
  experience?: string | null;
  materials?: string[] | null;
  capacity?: string | null;
  portfolioFileKeys?: string[];
};

export type UploadedPortfolioFile = {
  fileKey: string;
  originalName: string;
  sizeBytes: number;
};
