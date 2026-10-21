import api from "../lib/api";

export const subscribeNewsletter = async (email: string): Promise<void> => {
  await api.post("/newsletter/subscribe", { email: email.trim() });
};

export const confirmNewsletter = async (token: string): Promise<void> => {
  await api.post("/newsletter/confirm", { token });
};

export const unsubscribeNewsletter = async (token: string): Promise<void> => {
  await api.post("/newsletter/unsubscribe", { token });
};
