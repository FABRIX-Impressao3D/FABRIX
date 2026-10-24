import { listActivity, type ActivityQuery } from "../services/adminService";
import type { AdminActivity } from "../types/admin";
import { activityDetail, activityTarget } from "./auditActions";
import { formatDateTime } from "./format";

const PAGE_SIZE = 100;
const MAX_PAGES = 10; // até 1.000 registros por exportação

export const fetchAllActivity = async (
  filters: Omit<ActivityQuery, "page" | "limit">,
): Promise<AdminActivity[]> => {
  const items: AdminActivity[] = [];

  for (let page = 1; page <= MAX_PAGES; page++) {
    const result = await listActivity({ ...filters, page, limit: PAGE_SIZE });
    items.push(...result.items);
    if (page >= result.pagination.totalPages) break;
  }

  return items;
};

// Aspas escapadas e prefixo ' em = + - @: evita fórmula ao abrir na planilha.
const cell = (value: string) => {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const toActivityCsv = (items: AdminActivity[]): string => {
  const header = ["Data e hora", "Responsável", "Ação", "Detalhe", "Alvo", "Identificação"];
  const rows = items.map((entry) => {
    const target = activityTarget(entry);
    return [
      formatDateTime(entry.createdAt),
      entry.actor?.name ?? "—",
      entry.summary,
      activityDetail(entry),
      target.label,
      target.title,
    ];
  });

  // BOM + ";" para o Excel em pt-BR abrir acentos e colunas certo.
  return `\uFEFF${[header, ...rows]
    .map((row) => row.map(cell).join(";"))
    .join("\r\n")}`;
};

export const downloadCsv = (content: string, filename: string) => {
  const url = URL.createObjectURL(
    new Blob([content], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};