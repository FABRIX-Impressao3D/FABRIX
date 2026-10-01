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
