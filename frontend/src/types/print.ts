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
  trackingCode: string | null;
  estimatedPriceCents: number;
  quotedPriceCents: number | null;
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
