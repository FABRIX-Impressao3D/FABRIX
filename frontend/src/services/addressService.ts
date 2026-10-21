import api from "../lib/api";
import type { ShippingAddress } from "../types/print";

export type SavedAddress = {
  id: string;
  label: string | null;
  recipient: string;
  phone: string | null;
  cep: string;
  street: string;
  number: string;
  complement: string | null;
  district: string;
  city: string;
  state: string;
  isDefault: boolean;
};

export type CepInfo = {
  cep: string;
  street: string;
  district: string;
  city: string;
  state: string;
};

export type AddressPayload = {
  label?: string | null;
  recipient: string;
  phone?: string;
  cep: string;
  street: string;
  number: string;
  complement?: string;
  district: string;
  city: string;
  state: string;
  isDefault?: boolean;
};

// Campos do formulário (strings mascaradas) → o que a API aceita.
export const toAddressPayload = (
  address: ShippingAddress,
): Omit<AddressPayload, "label" | "isDefault"> => ({
  recipient: address.recipient.trim(),
  ...(address.phone.trim() && { phone: address.phone.trim() }),
  cep: address.cep,
  street: address.street.trim(),
  number: address.number.trim(),
  ...(address.complement.trim() && { complement: address.complement.trim() }),
  district: address.district.trim(),
  city: address.city.trim(),
  state: address.state.trim().toUpperCase(),
});

export const listAddresses = async (
  signal?: AbortSignal,
): Promise<SavedAddress[]> => {
  const { data } = await api.get<{ data: SavedAddress[] }>("/addresses", {
    signal,
  });
  return data.data;
};

export const createAddress = async (
  payload: AddressPayload,
): Promise<SavedAddress> => {
  const { data } = await api.post<{ data: SavedAddress }>(
    "/addresses",
    payload,
  );
  return data.data;
};

export const updateAddress = async (
  id: string,
  payload: Partial<AddressPayload>,
): Promise<SavedAddress> => {
  const { data } = await api.patch<{ data: SavedAddress }>(
    `/addresses/${id}`,
    payload,
  );
  return data.data;
};

export const deleteAddress = async (id: string): Promise<void> => {
  await api.delete(`/addresses/${id}`);
};

export const lookupCep = async (cep: string): Promise<CepInfo> => {
  const { data } = await api.get<{ data: CepInfo }>(
    `/addresses/cep/${cep.replace(/\D/g, "")}`,
  );
  return data.data;
};
