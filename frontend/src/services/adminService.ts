import api from "../lib/api";
import type { PagedResult } from "../hooks/usePagedResource";
import type { User } from "../types/auth";
import type {
  AdminActivity,
  AdminOverviewData,
  QueueTargetType,
  AdminModel,
  AdminPayout,
  AdminPrintRequest,
  AdminUser,
  AdminUserDetail,
  AdminUserRole,
  ContentReport,
  ContentReportDetail,
  PayoutSellerDetail,
  PayoutStats,
  PayoutSummaryRow,
  ReportReviewResult,
  ReportStatus,
  AdminCoupon,
  CouponPayload,
  ShippingRate,
  ShippingRegion,
  ModerationStatus,
  ModerationSort,
  AdminModelDetail,
} from "../types/admin";
import type { PrintRequestStatus } from "../types/print";
import type {
  ApplicationStatus,
  SellerApplication,
} from "../types/sellerApplication";
import type {
  AdminSupportRequest,
  AdminSupportRequestDetail,
  SupportCounts,
  SupportRequestStatus,
  SupportSubject,
} from "../types/support";

type Paged<T> = { data: T[]; pagination: PagedResult<T>["pagination"] };

const toPaged = <T>({ data, pagination }: Paged<T>): PagedResult<T> => ({
  items: data,
  pagination,
});

export const listSellerApplications = async (
  status?: ApplicationStatus,
  signal?: AbortSignal,
): Promise<SellerApplication[]> => {
  const { data } = await api.get<{ data: SellerApplication[] }>(
    "/seller-applications",
    {
      params: { status },
      signal,
    },
  );
  return data.data;
};

export type ReportCounts = Record<ReportStatus, number>;

export type ReportPage = PagedResult<ContentReport> & { counts: ReportCounts };

export const listReports = async (
  filters: {
    status?: ReportStatus;
    targetType?: ContentReport["targetType"];
    q?: string;
    page: number;
    limit: number;
  },
  signal?: AbortSignal,
): Promise<ReportPage> => {
  const { data } = await api.get<
    Paged<ContentReport> & { counts: ReportCounts }
  >("/reports", {
    params: { ...filters, q: filters.q || undefined },
    signal,
  });
  return { ...toPaged(data), counts: data.counts };
};

export type UserListQuery = {
  page: number;
  limit: number;
  search?: string;
  role?: "seller" | "admin" | "customer";
  sort?: "newest" | "oldest" | "name";
};

export const listUsers = async (
  { page, limit, search, role, sort }: UserListQuery,
  signal?: AbortSignal,
): Promise<PagedResult<User>> => {
  const { data } = await api.get<Paged<User>>("/users/all", {
    params: { page, limit, search: search || undefined, role, sort },
    signal,
  });
  return toPaged(data);
};

export const listAdminPrintRequests = async (
  status: PrintRequestStatus,
  page: number,
  limit: number,
  signal?: AbortSignal,
): Promise<PagedResult<AdminPrintRequest>> => {
  const { data } = await api.get<Paged<AdminPrintRequest>>(
    "/admin/print-requests",
    {
      params: { status, page, limit },
      signal,
    },
  );
  return toPaged(data);
};

export type ModerationPage = PagedResult<AdminModel> & {
  counts: Record<ModerationStatus, number>;
  pendingOverdue: number;
};

export const listModerationModels = async (
  filters: {
    status: ModerationStatus | "all";
    q: string;
    category: string;
    sort: ModerationSort;
    page: number;
    limit: number;
  },
  signal?: AbortSignal,
): Promise<ModerationPage> => {
  const { data } = await api.get<
    Paged<AdminModel> & {
      counts: Record<ModerationStatus, number>;
      pendingOverdue: number;
    }
  >("/admin/digital-models", {
    params: {
      ...filters,
      q: filters.q || undefined,
      category: filters.category || undefined,
    },
    signal,
  });
  return {
    ...toPaged(data),
    counts: data.counts,
    pendingOverdue: data.pendingOverdue,
  };
};

export const getSellerApplication = async (
  id: string,
  signal?: AbortSignal,
): Promise<SellerApplication> => {
  const { data } = await api.get<{ data: SellerApplication }>(
    `/seller-applications/${id}`,
    {
      signal,
    },
  );
  return data.data;
};

export const approveSellerApplication = async (
  id: string,
): Promise<SellerApplication> => {
  const { data } = await api.patch<{ data: SellerApplication }>(
    `/seller-applications/${id}/approve`,
  );
  return data.data;
};

export const rejectSellerApplication = async (
  id: string,
  rejectionReason: string,
): Promise<SellerApplication> => {
  const { data } = await api.patch<{ data: SellerApplication }>(
    `/seller-applications/${id}/reject`,
    { rejectionReason },
  );
  return data.data;
};

export const getAdminPrintRequest = async (
  id: string,
  signal?: AbortSignal,
): Promise<AdminPrintRequest> => {
  const { data } = await api.get<{ data: AdminPrintRequest }>(
    `/admin/print-requests/${id}`,
    {
      signal,
    },
  );
  return data.data;
};

export const getAdminPrintFileUrl = async (id: string): Promise<string> => {
  const { data } = await api.get<{ data: { downloadUrl: string } }>(
    `/admin/print-requests/${id}/file`,
  );
  return data.data.downloadUrl;
};

export const quotePrint = async (
  id: string,
  priceCents: number,
  note: string | null,
) => {
  await api.patch(`/admin/print-requests/${id}/quote`, { priceCents, note });
};

export const startPrintProduction = async (id: string) => {
  await api.patch(`/admin/print-requests/${id}/start-production`);
};

export const shipPrint = async (id: string, trackingCode: string) => {
  await api.patch(`/admin/print-requests/${id}/ship`, { trackingCode });
};

export const deliverPrint = async (id: string) => {
  await api.patch(`/admin/print-requests/${id}/deliver`);
};

export const adminCancelPrint = async (id: string, reason: string) => {
  await api.patch(`/admin/print-requests/${id}/cancel`, { reason });
};

export const getReport = async (
  id: string,
  signal?: AbortSignal,
): Promise<ContentReportDetail> => {
  const { data } = await api.get<{ data: ContentReportDetail }>(
    `/reports/${id}`,
    { signal },
  );
  return data.data;
};

export const reviewReport = async (
  id: string,
  body: {
    status: Exclude<ReportStatus, "pending">;
    resolutionNote: string;
    hideContent: boolean;
  },
): Promise<ReportReviewResult> => {
  const { data } = await api.patch<{ data: ReportReviewResult }>(
    `/reports/${id}/review`,
    body,
  );
  return data.data;
};

export const suspendModel = async (id: string, reason: string) => {
  await api.patch(`/admin/digital-models/${id}/suspend`, { reason });
};

export const listAdminUsers = async (
  filters: {
    q: string;
    role: AdminUserRole | undefined;
    page: number;
    limit: number;
  },
  signal?: AbortSignal,
): Promise<PagedResult<AdminUser>> => {
  const { data } = await api.get<Paged<AdminUser>>("/admin/users", {
    params: { ...filters, q: filters.q || undefined },
    signal,
  });
  return toPaged(data);
};

export const getAdminUser = async (
  id: string,
  signal?: AbortSignal,
): Promise<AdminUserDetail> => {
  const { data } = await api.get<{ data: AdminUserDetail }>(
    `/admin/users/${id}`,
    { signal },
  );
  return data.data;
};

export const revokeSeller = async (userId: string, reason: string) => {
  await api.patch(`/admin/sellers/${userId}/revoke`, { reason });
};

export const blockUser = async (userId: string, reason: string) => {
  await api.patch(`/admin/users/${userId}/block`, { reason });
};

export const unblockUser = async (userId: string, note?: string) => {
  await api.patch(`/admin/users/${userId}/unblock`, { note: note || undefined });
};

export const setUserAdmin = async (userId: string, isAdmin: boolean) => {
  await api.patch(`/admin/users/${userId}/admin`, { isAdmin });
};

export const restoreSeller = async (userId: string) => {
  await api.patch(`/admin/sellers/${userId}/restore`);
};

export const getModelFileUrl = async (id: string): Promise<string> => {
  const { data } = await api.get<{ data: { downloadUrl: string } }>(
    `/admin/digital-models/${id}/file`,
  );
  return data.data.downloadUrl;
};

export const getModerationModel = async (
  id: string,
  signal?: AbortSignal,
): Promise<AdminModelDetail> => {
  const { data } = await api.get<{ data: AdminModelDetail }>(
    `/admin/digital-models/${id}`,
    { signal },
  );
  return data.data;
};

export const approveModel = async (id: string, note: string | null) => {
  await api.patch(`/admin/digital-models/${id}/approve`, { note });
};

export const rejectModel = async (id: string, reason: string) => {
  await api.patch(`/admin/digital-models/${id}/reject`, { reason });
};

export const restoreModel = async (id: string) => {
  await api.patch(`/admin/digital-models/${id}/restore`);
};

export const getPayoutSummary = async (
  signal?: AbortSignal,
): Promise<{ rows: PayoutSummaryRow[]; stats: PayoutStats }> => {
  const { data } = await api.get<{
    data: PayoutSummaryRow[];
    stats: PayoutStats;
  }>("/admin/payouts/summary", { signal });
  return { rows: data.data, stats: data.stats };
};

export const getPayoutSeller = async (
  sellerId: string,
  signal?: AbortSignal,
): Promise<PayoutSellerDetail> => {
  const { data } = await api.get<{ data: PayoutSellerDetail }>(
    `/admin/payouts/sellers/${sellerId}`,
    { signal },
  );
  return data.data;
};

// CSV do histórico: baixa pelo Axios (com o token) e entrega como arquivo.
export const downloadPayoutsCsv = async (sellerId?: string) => {
  const { data } = await api.get<Blob>("/admin/payouts/export", {
    params: { sellerId },
    responseType: "blob",
  });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");

  link.href = url;
  link.download = "repasses-fabrix.csv";
  link.click();
  URL.revokeObjectURL(url);
};

export const listAdminPayouts = async (
  sellerId: string | undefined,
  page: number,
  limit: number,
  signal?: AbortSignal,
): Promise<PagedResult<AdminPayout>> => {
  const { data } = await api.get<Paged<AdminPayout>>("/admin/payouts", {
    params: { sellerId, page, limit },
    signal,
  });
  return toPaged(data);
};

export const createPayout = async (body: {
  sellerId: string;
  expectedAmountCents: number;
  note: string | null;
}) => {
  await api.post("/admin/payouts", body);
};

export const getAdminOverview = async (
  signal?: AbortSignal,
): Promise<AdminOverviewData> => {
  const { data } = await api.get<{ data: AdminOverviewData }>(
    "/admin/overview",
    { signal },
  );
  return data.data;
};

export type ActivityQuery = {
  page: number;
  limit: number;
  action?: string;
  targetType?: string;
  targetId?: string;
  actorId?: string;
  from?: string;
  to?: string;
};

export const listActivity = async (
  { page, limit, ...filters }: ActivityQuery,
  signal?: AbortSignal,
): Promise<PagedResult<AdminActivity>> => {
  const { data } = await api.get<Paged<AdminActivity>>("/admin/activity", {
    params: { page, limit, ...filters },
    signal,
  });
  return toPaged(data);
};

// assigneeId: id de um administrador, "me" (assumir) ou null (liberar).
export const assignQueueItem = async (
  targetType: QueueTargetType,
  targetId: string,
  assigneeId: string | "me" | null,
): Promise<void> => {
  await api.put(`/admin/queue-assignments/${targetType}/${targetId}`, {
    assigneeId,
  });
};

export const listCoupons = async (
  signal?: AbortSignal,
): Promise<AdminCoupon[]> => {
  const { data } = await api.get<{ data: AdminCoupon[] }>("/admin/coupons", {
    signal,
  });
  return data.data;
};

export const createCoupon = async (
  body: CouponPayload & { code: string },
): Promise<{ id: string; code: string }> => {
  const { data } = await api.post<{ data: { id: string; code: string } }>(
    "/admin/coupons",
    body,
  );
  return data.data;
};

export const updateCoupon = async (id: string, body: CouponPayload) => {
  await api.patch(`/admin/coupons/${id}`, body);
};

export const listShippingRates = async (
  signal?: AbortSignal,
): Promise<ShippingRate[]> => {
  const { data } = await api.get<{ data: ShippingRate[] }>(
    "/admin/shipping-rates",
    { signal },
  );
  return data.data;
};

export const updateShippingRate = async (
  region: ShippingRegion,
  changes: Partial<Omit<ShippingRate, "region">>,
) => {
  await api.patch(`/admin/shipping-rates/${region}`, changes);
};

export type SupportRequestPage = PagedResult<AdminSupportRequest> & {
  counts: SupportCounts;
};

export const listSupportRequests = async (
  filters: {
    status: SupportRequestStatus | undefined;
    subject: SupportSubject | undefined;
    q: string;
    page: number;
    limit: number;
  },
  signal?: AbortSignal,
): Promise<SupportRequestPage> => {
  const { data } = await api.get<
    Paged<AdminSupportRequest> & { counts: SupportCounts }
  >("/admin/support-requests", {
    params: { ...filters, q: filters.q || undefined },
    signal,
  });
  return { ...toPaged(data), counts: data.counts };
};

export const getSupportRequest = async (
  id: string,
  signal?: AbortSignal,
): Promise<AdminSupportRequestDetail> => {
  const { data } = await api.get<{ data: AdminSupportRequestDetail }>(
    `/admin/support-requests/${id}`,
    { signal },
  );
  return data.data;
};

export const updateSupportRequest = async (
  id: string,
  body: { status: SupportRequestStatus; note: string | null },
) => {
  await api.patch(`/admin/support-requests/${id}`, body);
};
