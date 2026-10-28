import { AlertTriangle } from "lucide-react";
import { useId } from "react";
import type { ConfirmOptions } from "../../contexts/ConfirmContext";
import Button from "./Button";
import Dialog from "./Dialog";

type ConfirmDialogProps = {
  options: ConfirmOptions;
  open: boolean;
  onAnswer: (confirmed: boolean) => void;
};

// O foco começa em "Cancelar" (primeiro botão): Enter sem querer não apaga nada.
const ConfirmDialog = ({ options, open, onAnswer }: ConfirmDialogProps) => {
  const titleId = useId();

  return (
    <Dialog
      open={open}
      labelledBy={titleId}
      className="max-w-110"
      onClose={() => onAnswer(false)}
    >
      <div className="flex flex-col gap-4">
        {options.danger && (
          <span className="flex size-11 items-center justify-center rounded-full bg-warning-soft text-warning">
            <AlertTriangle size={22} aria-hidden />
          </span>
        )}
        <h2 id={titleId} className="text-xl font-semibold">
          {options.title}
        </h2>
        {options.message && (
          <p className="text-[15px] text-ink-muted">{options.message}</p>
        )}
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => onAnswer(false)}>
            {options.cancelLabel ?? "Cancelar"}
          </Button>
          <Button onClick={() => onAnswer(true)}>
            {options.confirmLabel ?? "Confirmar"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
};

export default ConfirmDialog;
