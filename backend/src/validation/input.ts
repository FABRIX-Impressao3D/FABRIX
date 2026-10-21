import { AppError } from "../errors/AppError";

export const requireTrimmedString = (
  value: unknown,
  message: string,
): string => {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(message, 400);
  }

  return value.trim();
};

export const requireEnumValue = <T extends string>(
  value: unknown,
  allowedValues: readonly T[],
  message: string,
): T => {
  const normalizedValue = requireTrimmedString(value, message).toLowerCase();

  if (!allowedValues.includes(normalizedValue as T)) {
    throw new AppError(message, 400);
  }

  return normalizedValue as T;
};

export const requireEmail = (value: unknown, message: string): string => {
  const normalizedValue = requireTrimmedString(value, message).toLowerCase();

  if (
    normalizedValue.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedValue)
  ) {
    throw new AppError(message, 400);
  }

  return normalizedValue;
};

// Telefone brasileiro com DDD. Aceita máscara ("(11) 99999-1234"), "+55" e
// espaços; devolve só os dígitos (10 fixo ou 11 celular).
export const requirePhone = (value: unknown, message: string): string => {
  if (typeof value !== "string") {
    throw new AppError(message, 400);
  }

  let digits = value.replace(/\D/g, "");

  if (digits.length > 11 && digits.startsWith("55")) {
    digits = digits.slice(2);
  }

  const validDdd = /^[1-9][1-9]/.test(digits);
  const validLength =
    digits.length === 10 || (digits.length === 11 && digits[2] === "9");

  if (!validDdd || !validLength) {
    throw new AppError(message, 400);
  }

  return digits;
};

// CPF com dígitos verificadores. Aceita máscara ("123.456.789-09") e devolve
// só os 11 dígitos. Rejeita sequências repetidas ("111.111.111-11").
export const requireCpf = (value: unknown, message: string): string => {
  if (typeof value !== "string") {
    throw new AppError(message, 400);
  }

  const digits = value.replace(/\D/g, "");

  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) {
    throw new AppError(message, 400);
  }

  const checkDigit = (length: number) => {
    let sum = 0;

    for (let index = 0; index < length; index += 1) {
      sum += Number(digits[index]) * (length + 1 - index);
    }

    const rest = (sum * 10) % 11;

    return rest === 10 ? 0 : rest;
  };

  if (
    checkDigit(9) !== Number(digits[9]) ||
    checkDigit(10) !== Number(digits[10])
  ) {
    throw new AppError(message, 400);
  }

  return digits;
};

// CNPJ com dígitos verificadores. Aceita máscara ("11.222.333/0001-81") e
// devolve só os 14 dígitos. Rejeita sequências repetidas.
export const requireCnpj = (value: unknown, message: string): string => {
  if (typeof value !== "string") {
    throw new AppError(message, 400);
  }

  const digits = value.replace(/\D/g, "");

  if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) {
    throw new AppError(message, 400);
  }

  const checkDigit = (length: number) => {
    const weights =
      length === 12
        ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let sum = 0;

    for (let index = 0; index < length; index += 1) {
      sum += Number(digits[index]) * weights[index];
    }

    const rest = sum % 11;

    return rest < 2 ? 0 : 11 - rest;
  };

  if (
    checkDigit(12) !== Number(digits[12]) ||
    checkDigit(13) !== Number(digits[13])
  ) {
    throw new AppError(message, 400);
  }

  return digits;
};

// CPF (11 dígitos) ou CNPJ (14), só dígitos na saída.
export const requireDocument = (value: unknown, message: string): string => {
  if (typeof value !== "string") {
    throw new AppError(message, 400);
  }

  const digits = value.replace(/\D/g, "");

  return digits.length === 14
    ? requireCnpj(digits, message)
    : requireCpf(digits, message);
};

// Ausente (undefined/null) vale `fallback`; qualquer outra coisa além de
// true/false é erro, para "false" (string) não virar verdadeiro sem querer.
export const requireOptionalBoolean = (
  value: unknown,
  message: string,
  fallback = false,
): boolean => {
  if (value === undefined || value === null) {
    return fallback;
  }

  if (typeof value !== "boolean") {
    throw new AppError(message, 400);
  }

  return value;
};

// Código de cupom: letras, números, "_" e "-", sempre devolvido em maiúsculas.
export const requireCouponCode = (value: unknown, message: string): string => {
  const code = requireTrimmedString(value, message).toUpperCase();

  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
    throw new AppError(message, 400);
  }

  return code;
};

// Inteiro dentro de [min, max]; outros tipos (inclusive string) são erro.
export const requireIntegerInRange = (
  value: unknown,
  min: number,
  max: number,
  message: string,
): number => {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  ) {
    throw new AppError(message, 400);
  }

  return value;
};

// Data ISO 8601 (ex.: "2026-12-31T23:59:59-03:00").
export const requireIsoDate = (value: unknown, message: string): Date => {
  if (typeof value !== "string") {
    throw new AppError(message, 400);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new AppError(message, 400);
  }

  return date;
};

export const requirePassword = (value: unknown, message: string): string => {
  // Sem trim: espaços podem fazer parte da senha.
  if (typeof value !== "string" || value.length < 8 || value.length > 72) {
    throw new AppError(message, 400);
  }

  return value;
};

export const requireOptionalUrl = (
  value: unknown,
  message: string,
): string | null => {
  if (value === undefined || value === null) {
    return null;
  }

  const normalizedValue = requireTrimmedString(value, message);

  try {
    const url = new URL(normalizedValue);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error("Unsupported URL protocol");
    }
  } catch {
    throw new AppError(message, 400);
  }

  return normalizedValue;
};

export const requireNonNegativeInteger = (
  value: unknown,
  message: string,
): number => {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new AppError(message, 400);
  }

  return value;
};

export const requireStringArray = (
  value: unknown,
  message: string,
): string[] => {
  if (
    !Array.isArray(value) ||
    value.some((item) => typeof item !== "string" || !item.trim())
  ) {
    throw new AppError(message, 400);
  }

  return value.map((item) => item.trim());
};

export const requireUuid = (value: unknown, message: string): string => {
  const normalizedValue = requireTrimmedString(value, message);

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      normalizedValue,
    )
  ) {
    throw new AppError(message, 400);
  }

  return normalizedValue;
};

export const requireUuidArray = (
  value: unknown,
  message: string,
): string[] => {
  if (!Array.isArray(value)) {
    throw new AppError(message, 400);
  }

  return value.map((item) => requireUuid(item, message));
};

// CEP brasileiro: aceita "01310-100" e devolve só os 8 dígitos.
export const requireCep = (value: unknown, message: string): string => {
  if (typeof value !== "string") {
    throw new AppError(message, 400);
  }

  const digits = value.replace(/\D/g, "");

  if (digits.length !== 8) {
    throw new AppError(message, 400);
  }

  return digits;
};

export const BRAZILIAN_STATES = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
  "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC",
  "SP", "SE", "TO",
] as const;

export const requireUf = (value: unknown, message: string): string => {
  const uf = requireTrimmedString(value, message).toUpperCase();

  if (!(BRAZILIAN_STATES as readonly string[]).includes(uf)) {
    throw new AppError(message, 400);
  }

  return uf;
};

export const optionalTrimmedString = (
  value: unknown,
  maxLength: number,
  message: string,
): string | null => {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  if (typeof value !== "string" || value.trim().length > maxLength) {
    throw new AppError(message, 400);
  }

  return value.trim() || null;
};
