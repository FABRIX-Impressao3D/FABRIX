import api from "../lib/api";
import type {
  SupportRequestInput,
  SupportRequestReceipt,
} from "../types/support";

export const sendSupportRequest = async (
  input: SupportRequestInput,
): Promise<SupportRequestReceipt> => {
  const { data } = await api.post<{ data: SupportRequestReceipt }>(
    "/support-requests",
    input,
  );
  return data.data;
};
