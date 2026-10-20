import api from "../lib/api";
import type { PagedResult } from "../hooks/usePagedResource";
import type { User } from "../types/auth";
import type {
  AdminActivity,
  AdminModel,
  AdminOverviewData,
  AdminPrintRequest,
  ContentReport,
  ReportStatus,
} from "../types/admin";
import type { PrintRequestStatus } from "../types/print";
import type { ModelStatus } from "../types/seller";
import type {
  ApplicationStatus,
  SellerApplication,
} from "../types/sellerApplication";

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

export const listReports = async (
  status: ReportStatus | undefined,
  page: number,
  limit: number,
  signal?: AbortSignal,
): Promise<PagedResult<ContentReport>> => {
  const { data } = await api.get<Paged<ContentReport>>("/reports", {
    params: { status, page, limit },
    signal,
  });
  return toPaged(data);
};

export const getReport = async (
  id: string,
  signal?: AbortSignal,
): Promise<ContentReport> => {
  const { data } = await api.get<{ data: ContentReport }>(`/reports/${id}`, {
    signal,
  });
  return data.data;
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

export const listModerationModels = async (
  status: ModelStatus,
  page: number,
  limit: number,
  signal?: AbortSignal,
): Promise<PagedResult<AdminModel>> => {
  const { data } = await api.get<Paged<AdminModel>>("/admin/digital-models", {
    params: { status, page, limit },
    signal,
  });
  return toPaged(data);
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
