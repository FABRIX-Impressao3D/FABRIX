import api from "../lib/api";
import type { PagedResult } from "../hooks/usePagedResource";
import type { Pagination } from "../types/catalog";
import type {
  AppNotification,
  NotificationCategory,
} from "../types/notification";

export const listNotifications = async (
  filters: {
    category?: NotificationCategory;
    unreadOnly: boolean;
    page: number;
    limit: number;
  },
  signal?: AbortSignal,
): Promise<PagedResult<AppNotification>> => {
  const { data } = await api.get<{
    data: AppNotification[];
    pagination: Pagination;
  }>("/notifications", {
    params: {
      ...filters,
      unreadOnly: filters.unreadOnly ? "true" : undefined,
    },
    signal,
  });
  return { items: data.data, pagination: data.pagination };
};

export const getUnreadCount = async (signal?: AbortSignal): Promise<number> => {
  const { data } = await api.get<{ data: { unreadCount: number } }>(
    "/notifications/unread-count",
    { signal },
  );
  return data.data.unreadCount;
};

export const markNotificationRead = async (id: string) => {
  await api.patch(`/notifications/${id}/read`);
};

export const markAllNotificationsRead = async () => {
  await api.patch("/notifications/read-all");
};
