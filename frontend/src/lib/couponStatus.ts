import type { AdminCoupon } from "../types/admin";
import { formatDate, formatPrice } from "./format";

type Tone = "blue" | "success" | "warning" | "neutral";

export type CouponStatus =
  | "active"
  | "scheduled"
  | "paused"
  | "exhausted"
  | "expired";

export const COUPON_STATUS_INFO: Record<
  CouponStatus,
  { label: string; tone: Tone }
> = {
  active: { label: "Ativo", tone: "success" },
  scheduled: { label: "Agendado", tone: "blue" },
  paused: { label: "Pausado", tone: "warning" },
  exhausted: { label: "Esgotado", tone: "neutral" },
  expired: { label: "Expirado", tone: "neutral" },
};

// `now` é o momento da carga, para o render continuar puro (sem Date.now()).
export const couponStatus = (
  coupon: AdminCoupon,
  now: number,
): CouponStatus => {
  if (!coupon.active) return "paused";
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() <= now) {
    return "expired";
  }
  if (coupon.maxRedemptions !== null && coupon.used >= coupon.maxRedemptions) {
    return "exhausted";
  }
  if (coupon.startsAt && new Date(coupon.startsAt).getTime() > now) {
    return "scheduled";
  }
  return "active";
};

export const formatCouponValue = ({
  type,
  value,
}: Pick<AdminCoupon, "type" | "value">): string =>
  type === "percent"
    ? `${value}% de desconto`
    : `${formatPrice(value)} de desconto`;

export const formatCouponValidity = ({
  startsAt,
  expiresAt,
}: Pick<AdminCoupon, "startsAt" | "expiresAt">): string => {
  if (startsAt && expiresAt) {
    return `${formatDate(startsAt)} a ${formatDate(expiresAt)}`;
  }
  if (expiresAt) return `Até ${formatDate(expiresAt)}`;
  if (startsAt) return `A partir de ${formatDate(startsAt)}`;
  return "Sem prazo";
};

const pad = (value: number) => String(value).padStart(2, "0");

// ISO -> "AAAA-MM-DD" no fuso do navegador (valor do <input type="date">).
export const toDateInput = (iso: string): string => {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

// "AAAA-MM-DD" -> ISO: começo (00h00) ou fim (23h59) do dia, no horário local.
export const fromDateInput = (date: string, edge: "start" | "end"): string =>
  new Date(
    `${date}T${edge === "start" ? "00:00:00" : "23:59:59"}`,
  ).toISOString();
