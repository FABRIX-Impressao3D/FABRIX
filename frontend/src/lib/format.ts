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
