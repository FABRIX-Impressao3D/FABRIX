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
