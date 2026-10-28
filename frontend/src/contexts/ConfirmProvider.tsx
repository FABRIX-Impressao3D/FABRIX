import { useCallback, useState, type ReactNode } from "react";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import { ConfirmContext, type ConfirmOptions } from "./ConfirmContext";

type Pending = ConfirmOptions & { resolve: (confirmed: boolean) => void };

// Um diálogo para o app todo: quem chama espera a resposta com await.
// O texto continua montado depois de fechar, para a saída animar com ele.
const ConfirmProvider = ({ children }: { children: ReactNode }) => {
  const [pending, setPending] = useState<Pending | null>(null);
  const [open, setOpen] = useState(false);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setPending({ ...options, resolve });
        setOpen(true);
      }),
    [],
  );

  const answer = (confirmed: boolean) => {
    pending?.resolve(confirmed);
    setOpen(false);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && (
        <ConfirmDialog options={pending} open={open} onAnswer={answer} />
      )}
    </ConfirmContext.Provider>
  );
};

export default ConfirmProvider;
