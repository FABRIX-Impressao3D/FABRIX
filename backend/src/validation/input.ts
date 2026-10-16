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
