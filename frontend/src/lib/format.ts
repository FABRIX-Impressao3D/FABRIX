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
