export type PrintModel = {
  id: string;
  title: string;
  thumbnailUrl: string | null;
};

export type MeshWarning = { code: string; message: string };

// Resultado da análise da malha, feita no servidor.
export type MeshAnalysis = {
  format: "stl" | "obj" | "3mf";
  triangleCount: number;
  boundingBoxMm: SizeMm;
  volumeCm3: number;
  watertight: boolean | null;
  objectCount: number | null;
  degenerateFaces: number;
  invertedNormals: boolean | null;
  warnings: MeshWarning[];
};

export type SizeMm = { x: number; y: number; z: number };

// De onde vem o arquivo a imprimir.
export type PrintSource =
  | { kind: "model"; model: PrintModel }
  | {
      kind: "upload";
      fileKey: string;
      fileName: string;
      sizeBytes: number;
      analysis: MeshAnalysis | null;
    };

export type PrintMaterial = "pla" | "petg" | "abs" | "tpu" | "resin";

export type PrintConfig = {
  material: PrintMaterial;
  color: string;
  infillPercentage: number;
  layerHeightMm: number;
  quantity: number;
  notes: string;
  // Escala sobre o arquivo: em percentual ou pela altura final desejada.
  scaleMode: "percent" | "height";
  scalePercent: number;
  targetHeightMm: number;
};

export type ShippingQuote = {
  region: string;
  priceCents: number;
  deliveryDays: number;
};

export type PrintScale = {
  scalePercent: number;
  finalSizeMm: SizeMm;
  volumeCm3: number;
  warnings: MeshWarning[];
};

export type PrintEstimate = {
  estimatedPriceCents: number;
  unitPriceCents: number;
  setupFeeCents: number;
  // null quando o arquivo não tem dimensões conhecidas (ex.: ZIP).
  scale: PrintScale | null;
};

export type PrintRequestStatus =
  | "requested"
  | "quoted"
  | "paid"
  | "in_production"
  | "shipped"
  | "delivered"
  | "canceled";

export type PrintRequest = {
  id: string;
  userId: string;
  digitalModelId: string | null;
  customFileKey: string | null;
  material: PrintMaterial;
  color: string;
  infillPercentage: number;
  layerHeightMm: number;
  quantity: number;
  notes: string | null;
  shippingAddress: string;
  analysis: MeshAnalysis | null;
  scalePercent: number;
  finalSizeMm: SizeMm | null;
  volumeCm3: number | null;
  trackingCode: string | null;
  estimatedPriceCents: number;
  quotedPriceCents: number | null;
  // Frete da região do destino (0 em pedidos antigos, cuja cotação já o incluía).
  shippingCents: number;
  shippingDays: number | null;
  shippingRegion: string | null;
  // Cotação + frete: o valor cobrado.
  totalCents: number | null;
  operatorNote: string | null;
  paidAt: string | null;
  refundedAt: string | null;
  status: PrintRequestStatus;
  digitalModel: PrintModel | null;
  createdAt: string;
  updatedAt: string;
};

export type ShippingAddress = {
  recipient: string;
  phone: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  state: string;
};
