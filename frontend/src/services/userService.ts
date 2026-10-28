import api from "../lib/api";
import type { User } from "../types/auth";

export type UpdateProfilePayload = {
  name?: string;
  phone?: string;
  // null remove o CPF.
  cpf?: string | null;
  newsletter?: boolean;
  // fileKey do upload da foto; null remove.
  avatarKey?: string | null;
};

export const updateMe = async (
  payload: UpdateProfilePayload,
): Promise<User> => {
  const { data } = await api.patch<{ data: User }>("/users/me", payload);
  return data.data;
};

export const getMe = async (): Promise<User> => {
  const { data } = await api.get<{ data: User }>("/users/me");
  return data.data;
};
