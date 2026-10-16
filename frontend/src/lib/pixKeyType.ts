import type { PixKeyType } from "../types/seller";

export const PIX_LABELS: Record<PixKeyType, string> = {
  cpf: "CPF",
  cnpj: "CNPJ",
  email: "E-mail",
  phone: "Celular",
  random: "Chave aleatória",
};

export const PIX_TYPES = Object.keys(PIX_LABELS) as PixKeyType[];
