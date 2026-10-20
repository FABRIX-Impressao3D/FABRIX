const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export const formatPrice = (cents: number): string =>
  currency.format(cents / 100);

export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("pt-BR");

// Exibição amigável: o id real continua sendo o UUID.
export const formatOrderNumber = (id: string): string =>
  `FBX-${id.slice(0, 8).toUpperCase()}`;

// Backend não tem número sequencial: deriva um código curto do id.
export const formatOrderCode = (id: string): string =>
  `FBX-${id.slice(0, 8).toUpperCase()}`;

export const onlyDigits = (value: string): string => value.replace(/\D/g, "");

// Máscara progressiva de telefone BR: (11) 99999-1234 ou (11) 3333-1234.
export const formatPhone = (value: string): string => {
  const digits = onlyDigits(value).slice(0, 11);

  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
};

// Mesma regra do backend: DDD válido e 10 dígitos, ou 11 começando em 9.
export const isValidPhone = (value: string): boolean => {
  const digits = onlyDigits(value);
  return (
    /^[1-9][1-9]/.test(digits) &&
    (digits.length === 10 || (digits.length === 11 && digits[2] === "9"))
  );
};

// Máscara progressiva de CPF: 000.000.000-00.
export const formatCpf = (value: string): string => {
  const digits = onlyDigits(value).slice(0, 11);

  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  }
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
};

// Mesma regra do backend: 11 dígitos, não repetidos, dígitos verificadores.
export const isValidCpf = (value: string): boolean => {
  const digits = onlyDigits(value);

  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;

  const checkDigit = (length: number): number => {
    let sum = 0;
    for (let index = 0; index < length; index += 1) {
      sum += Number(digits[index]) * (length + 1 - index);
    }
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };

  return (
    checkDigit(9) === Number(digits[9]) && checkDigit(10) === Number(digits[10])
  );
};

export const getInitials = (name: string): string =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

// "74,90" ou "74.90" -> 7490; inválido ou negativo -> undefined
export const parsePriceToCents = (value: string): number | undefined => {
  const parsed = Number(value.trim().replace(",", "."));
  return value.trim() !== "" && Number.isFinite(parsed) && parsed >= 0
    ? Math.round(parsed * 100)
    : undefined;
};

export const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });

// Backend não tem protocolo: deriva um código curto do id.
export const formatApplicationProtocol = (
  id: string,
  createdAt: string,
): string =>
  `SOL-${new Date(createdAt).getFullYear()}-${id.slice(0, 4).toUpperCase()}`;

export const formatFileSize = (bytes: number): string =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export const formatPrintProtocol = (id: string, createdAt: string): string =>
  `IMP-${new Date(createdAt).getFullYear()}-${id.slice(0, 4).toUpperCase()}`;

export const formatCep = (value: string): string => {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return digits.length > 5
    ? `${digits.slice(0, 5)}-${digits.slice(5)}`
    : digits;
};

export const formatReportProtocol = (id: string, createdAt: string): string =>
  `DEN-${new Date(createdAt).getFullYear()}-${id.slice(0, 4).toUpperCase()}`;

export const formatLongDate = (date: Date): string =>
  date.toLocaleDateString("pt-BR", { dateStyle: "long" });

// 7490 -> "74,90" (para preencher campos de preço)
export const centsToInput = (cents: number): string =>
  (cents / 100).toFixed(2).replace(".", ",");
