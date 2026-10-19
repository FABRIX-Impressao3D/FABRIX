import type { PrintConfig, PrintMaterial } from "../types/print";

export const MATERIALS: Record<
  PrintMaterial,
  { label: string; description: string }
> = {
  pla: {
    label: "PLA — ideal para uso interno",
    description: "Bom acabamento para ambientes internos. Evite calor intenso.",
  },
  petg: {
    label: "PETG — mais resistente",
    description: "Mais resistente a impacto e umidade que o PLA.",
  },
  abs: {
    label: "ABS — resistente ao calor",
    description: "Suporta temperaturas maiores; indicado para peças técnicas.",
  },
  tpu: {
    label: "TPU — flexível",
    description: "Material emborrachado, para peças que precisam dobrar.",
  },
  resin: {
    label: "Resina — alto detalhe",
    description: "Detalhes finos e superfície lisa, ideal para miniaturas.",
  },
};

export const MATERIAL_OPTIONS = Object.keys(MATERIALS) as PrintMaterial[];

// Rótulo curto (resumos): "PLA", "Resina"...
export const materialName = (material: PrintMaterial): string =>
  MATERIALS[material].label.split(" — ")[0];

export const COLORS = [
  { name: "Azul profundo", className: "bg-navy" },
  { name: "Azul céu", className: "bg-product-sky" },
  { name: "Areia", className: "bg-product-sand" },
  { name: "Grafite", className: "bg-product-graphite" },
];

export const FINISHES = [
  { value: 0.12, label: "Detalhado • camada 0,12 mm" },
  { value: 0.2, label: "Padrão • camada 0,20 mm" },
  { value: 0.28, label: "Rápido • camada 0,28 mm" },
];

export const INFILLS = [
  { value: 10, label: "Leve • 10%" },
  { value: 20, label: "Padrão • 20%" },
  { value: 50, label: "Reforçado • 50%" },
  { value: 100, label: "Maciço • 100%" },
];

export const finishLabel = (layerHeightMm: number): string =>
  FINISHES.find((item) => item.value === layerHeightMm)?.label ??
  `camada ${layerHeightMm.toFixed(2).replace(".", ",")} mm`;

export const DEFAULT_PRINT_CONFIG: PrintConfig = {
  material: "pla",
  color: COLORS[0].name,
  infillPercentage: 20,
  layerHeightMm: 0.2,
  quantity: 1,
  notes: "",
};

export const isValidQuantity = (quantity: number): boolean =>
  Number.isInteger(quantity) && quantity >= 1 && quantity <= 100;
