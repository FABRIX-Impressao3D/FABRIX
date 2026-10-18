import api from "../lib/api";

export const uploadPrintFile = async (file: File): Promise<string> => {
  const body = new FormData();
  body.append("file", file);
  const { data } = await api.post<{ data: { fileKey: string } }>(
    "/uploads/print-file",
    body,
  );
  return data.data.fileKey;
};
