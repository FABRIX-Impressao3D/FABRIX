export type ShippingRegion = "N" | "NE" | "CO" | "SE" | "S";

const REGION_STATES: Record<ShippingRegion, readonly string[]> = {
  N: ["AC", "AP", "AM", "PA", "RO", "RR", "TO"],
  NE: ["AL", "BA", "CE", "MA", "PB", "PE", "PI", "RN", "SE"],
  CO: ["DF", "GO", "MT", "MS"],
  SE: ["ES", "MG", "RJ", "SP"],
  S: ["PR", "RS", "SC"],
};

export const regionOfState = (state: string): ShippingRegion | null => {
  const uf = state.trim().toUpperCase();

  for (const [region, states] of Object.entries(REGION_STATES)) {
    if (states.includes(uf)) {
      return region as ShippingRegion;
    }
  }

  return null;
};
