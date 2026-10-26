export type SupportSubject =
  | "compras"
  | "impressao"
  | "conta"
  | "vender"
  | "outro";

export type SupportRequestInput = {
  name: string;
  email: string;
  subject: SupportSubject;
  orderReference: string | null;
  message: string;
  consent: boolean;
};

export type SupportRequestReceipt = {
  id: string;
  protocol: string;
  createdAt: string;
};
