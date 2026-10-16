import api from "../lib/api";
import type { User } from "../types/auth";

export type UpdateProfilePayload = {
  name?: string;
  phone?: string;
  // null remove o CPF.
  cpf?: string | null;
  newsletter?: boolean;
};

export const updateMe = async (payload: UpdateProfilePayload): Promise<User> => {
  const { data } = await api.patch<{ data: User }>("/users/me", payload);
  return data.data;
};
