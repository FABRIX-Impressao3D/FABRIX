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
