export type SupportSubject =
  | "compras"
  | "impressao"
  | "conta"
  | "vender"
  | "outro";

export type SupportRequestInput = {
  name: string;
  email: string;
  subject: SupportSubject;
  orderReference: string | null;
  message: string;
  consent: boolean;
};

export type SupportRequestReceipt = {
  id: string;
  protocol: string;
  createdAt: string;
};

export type SupportRequestStatus = "open" | "answered" | "closed";

export type SupportCounts = Record<SupportRequestStatus, number>;

export type AdminSupportRequest = {
  id: string;
  protocol: string;
  userId: string | null;
  name: string;
  email: string;
  subject: SupportSubject;
  orderReference: string | null;
  status: SupportRequestStatus;
  createdAt: string;
  updatedAt: string;
  excerpt: string;
};

export type SupportHistoryEntry = {
  id: string;
  summary: string;
  actor: { id: string; name: string } | null;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type AdminSupportRequestDetail = Omit<AdminSupportRequest, "excerpt"> & {
  message: string;
  consentedAt: string;
  account: { id: string; name: string; email: string } | null;
  history: SupportHistoryEntry[];
};
