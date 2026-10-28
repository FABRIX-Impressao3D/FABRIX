import { createContext, useContext } from "react";

export type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  // Ação destrutiva: mostra o ícone de alerta.
  danger?: boolean;
};

type Confirm = (options: ConfirmOptions) => Promise<boolean>;

export const ConfirmContext = createContext<Confirm | null>(null);

export const useConfirm = (): Confirm => {
  const context = useContext(ConfirmContext);
  if (!context)
    throw new Error("useConfirm deve ser usado dentro de <ConfirmProvider>.");
  return context;
};
