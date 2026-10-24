import type { ShippingRegion } from "../types/admin";

export const REGION_INFO: Record<
  ShippingRegion,
  { name: string; states: string[] }
> = {
  N: { name: "Norte", states: ["AC", "AP", "AM", "PA", "RO", "RR", "TO"] },
  NE: {
    name: "Nordeste",
    states: ["AL", "BA", "CE", "MA", "PB", "PE", "PI", "RN", "SE"],
  },
  CO: { name: "Centro-Oeste", states: ["DF", "GO", "MT", "MS"] },
  SE: { name: "Sudeste", states: ["ES", "MG", "RJ", "SP"] },
  S: { name: "Sul", states: ["PR", "RS", "SC"] },
};

export const TOTAL_STATES = Object.values(REGION_INFO).reduce(
  (sum, region) => sum + region.states.length,
  0,
);

// Aceita o código vindo da API (ex.: shippingRegion do pedido de impressão).
export const regionName = (region: string | null): string =>
  region && region in REGION_INFO
    ? REGION_INFO[region as ShippingRegion].name
    : "—";

export const formatShippingPrice = (cents: number): string =>
  cents === 0 ? "Grátis" : `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
