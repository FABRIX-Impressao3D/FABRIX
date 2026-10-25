import { Ban } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";

type BlockDialogProps = {
  name: string;
  busy: boolean;
  error: string | null;
  onConfirm: (alsoReport: boolean) => void;
  onCancel: () => void;
};

// <dialog> nativo: foco preso no modal e Esc para fechar.
const BlockDialog = ({
  name,
  busy,
  error,
  onConfirm,
  onCancel,
}: BlockDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [alsoReport, setAlsoReport] = useState(false);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="bloquear-titulo"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-full max-w-120 rounded-xl border border-line bg-card p-7 text-ink backdrop:bg-navy/50"
    >
      <div className="flex flex-col gap-4">
        <span className="flex size-11 items-center justify-center rounded-full bg-warning-soft text-warning">
          <Ban size={22} aria-hidden />
        </span>
        <h2 id="bloquear-titulo" className="text-2xl font-semibold">
          Bloquear {name}?
        </h2>
        <p className="text-[15px] text-ink-muted">
          Vocês não poderão trocar mensagens, comentar nos posts um do outro nem
          se seguir. A conversa fica guardada, mas sem novas mensagens.
        </p>
        <Checkbox
          label="Também denunciar esta conversa à equipe Fabrix"
          checked={alsoReport}
          disabled={busy}
          onChange={(event) => setAlsoReport(event.target.checked)}
        />
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
          >
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button variant="secondary" disabled={busy} onClick={onCancel}>
            Cancelar
          </Button>
          <Button disabled={busy} onClick={() => onConfirm(alsoReport)}>
            {busy ? "Bloqueando..." : "Bloquear usuário"}
          </Button>
        </div>
      </div>
    </dialog>
  );
};

export default BlockDialog;
