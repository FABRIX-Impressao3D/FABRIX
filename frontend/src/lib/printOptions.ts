import type {
  PrintConfig,
  PrintMaterial,
  PrintRequest,
  ShippingAddress,
} from "../types/print";
import { formatCep } from "./format";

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

export const EMPTY_ADDRESS: ShippingAddress = {
  recipient: "",
  phone: "",
  cep: "",
  street: "",
  number: "",
  complement: "",
  district: "",
  city: "",
  state: "",
};

// O backend guarda o endereço como texto: monta um formato padronizado.
export const formatShippingAddress = (address: ShippingAddress): string =>
  [
    address.recipient.trim(),
    `${address.street.trim()}, ${address.number.trim()}${
      address.complement.trim() ? ` • ${address.complement.trim()}` : ""
    }`,
    `${address.district.trim()} • ${address.city.trim()}/${address.state
      .trim()
      .toUpperCase()} • CEP ${formatCep(address.cep)}`,
    address.phone.trim() && `Tel.: ${address.phone.trim()}`,
  ]
    .filter(Boolean)
    .join("\n");

// Mensagem do primeiro problema encontrado, ou null se estiver tudo certo.
export const validateAddress = (address: ShippingAddress): string | null => {
  if (!address.recipient.trim()) return "Informe o nome de quem vai receber.";
  if (address.cep.replace(/\D/g, "").length !== 8)
    return "Informe um CEP com 8 dígitos.";
  if (!address.street.trim()) return "Informe a rua.";
  if (!address.number.trim()) return "Informe o número (ou “s/n”).";
  if (!address.district.trim()) return "Informe o bairro.";
  if (!address.city.trim()) return "Informe a cidade.";
  if (!/^[A-Za-z]{2}$/.test(address.state.trim()))
    return "Informe a UF com 2 letras.";
  return null;
};

// Arquivo próprio não tem nome guardado no backend: mostra o formato.
export const printFileName = (request: PrintRequest): string => {
  if (request.digitalModel) return request.digitalModel.title;
  const extension = request.customFileKey?.split(".").pop()?.toUpperCase();
  return extension ? `Arquivo próprio (${extension})` : "Arquivo próprio";
};

// Preço que vale agora: a cotação, se já existir; senão a estimativa.
export const printPrice = (request: PrintRequest) =>
  request.quotedPriceCents !== null
    ? { cents: request.quotedPriceCents, estimated: false }
    : { cents: request.estimatedPriceCents, estimated: true };
