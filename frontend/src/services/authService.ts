import api from "../lib/api";

export const requestPasswordReset = async (email: string): Promise<void> => {
  await api.post("/auth/forgot-password", { email: email.trim() });
};

export const resetPassword = async (
  token: string,
  password: string,
): Promise<void> => {
  await api.post("/auth/reset-password", { token, password });
};
