import type { PayoutSummaryRow } from "../types/admin";
import { toCsv } from "./csv";
import { formatPrice } from "./format";
import { PIX_LABELS } from "./pixKeyType";

export const sellerLabel = (row: PayoutSummaryRow) => row.storeName ?? row.name;

export const hasBalance = (row: PayoutSummaryRow) => row.availableCents > 0;

// E-mail pronto para avisar quem tem saldo, mas não cadastrou a chave.
export const pixReminderLink = (row: PayoutSummaryRow) =>
  `mailto:${row.email}?subject=${encodeURIComponent(
    "Cadastre sua chave Pix para receber na Fabrix",
  )}&body=${encodeURIComponent(
    `Olá! Você tem ${formatPrice(row.availableCents)} liberados para repasse. ` +
      "Cadastre sua chave Pix em Painel do vendedor > Recebimentos para recebermos o pagamento.",
  )}`;

export const toPayoutCsv = (rows: PayoutSummaryRow[]): string =>
  toCsv(
    [
      "Vendedor",
      "E-mail",
      "Tipo da chave",
      "Chave Pix",
      "Disponível",
      "Em carência",
      "Itens liberados",
    ],
    rows.map((row) => [
      sellerLabel(row),
      row.email,
      row.pixKeyType ? PIX_LABELS[row.pixKeyType] : "Sem chave",
      row.pixKey ?? "",
      formatPrice(row.availableCents),
      formatPrice(row.pendingCents),
      String(row.availableItems),
    ]),
  );
