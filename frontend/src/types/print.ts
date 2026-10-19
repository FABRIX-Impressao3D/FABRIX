export type PrintModel = {
  id: string;
  title: string;
  thumbnailUrl: string | null;
};

// De onde vem o arquivo a imprimir.
export type PrintSource =
  | { kind: "model"; model: PrintModel }
  | { kind: "upload"; fileKey: string; fileName: string; sizeBytes: number };

export type PrintMaterial = "pla" | "petg" | "abs" | "tpu" | "resin";

export type PrintConfig = {
  material: PrintMaterial;
  color: string;
  infillPercentage: number;
  layerHeightMm: number;
  quantity: number;
  notes: string;
};

export type PrintEstimate = {
  estimatedPriceCents: number;
  unitPriceCents: number;
  setupFeeCents: number;
};
