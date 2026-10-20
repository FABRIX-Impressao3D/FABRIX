import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import {
  listAdminPrintRequests,
  listModerationModels,
  listReports,
  listSellerApplications,
  listUsers,
} from "../services/adminService";
import type { User } from "../types/auth";
import type {
  AdminModel,
  AdminPrintRequest,
  ContentReport,
} from "../types/admin";
import type { PrintRequestStatus } from "../types/print";
import type { SellerApplication } from "../types/sellerApplication";

export const OVERVIEW_PRINT_STATUSES: PrintRequestStatus[] = [
  "requested",
  "quoted",
  "paid",
  "in_production",
  "shipped",
];

export type AdminOverview = {
  applications: SellerApplication[];
  reports: { items: ContentReport[]; total: number };
  users: User[];
  prints: Record<string, { items: AdminPrintRequest[]; total: number }>;
  models: { items: AdminModel[]; total: number };
  loadedAt: Date;
};

type Result = { version: number; overview?: AdminOverview; error?: string };

const useAdminOverview = () => {
  const [result, setResult] = useState<Result | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    Promise.all([
      listSellerApplications("pending", signal),
      listReports("pending", 1, 3, signal),
      listUsers(signal),
      Promise.all(
        OVERVIEW_PRINT_STATUSES.map((s) =>
          listAdminPrintRequests(s, 1, 3, signal),
        ),
      ),
      listModerationModels("pending_review", 1, 3, signal),
    ])
      .then(([applications, reports, users, printPages, models]) =>
        setResult({
          version,
          overview: {
            applications,
            reports: {
              items: reports.items,
              total: reports.pagination.totalItems,
            },
            users,
            prints: Object.fromEntries(
              OVERVIEW_PRINT_STATUSES.map((status, index) => [
                status,
                {
                  items: printPages[index].items,
                  total: printPages[index].pagination.totalItems,
                },
              ]),
            ),
            models: {
              items: models.items,
              total: models.pagination.totalItems,
            },
            loadedAt: new Date(),
          },
        }),
      )
      .catch((error: unknown) => {
        if (signal.aborted) return;
        setResult({
          version,
          error: getErrorMessage(error, "Não foi possível carregar o painel."),
        });
      });

    return () => controller.abort();
  }, [version]);

  return {
    loading: result?.version !== version,
    overview: result?.overview,
    error: result?.version === version ? result.error : undefined,
    refresh: () => setVersion((value) => value + 1),
  };
};

export default useAdminOverview;
