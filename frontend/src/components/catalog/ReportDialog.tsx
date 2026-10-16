import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { getErrorMessage } from "../../lib/api";
import { REPORT_REASON_LABELS, type ReportReason } from "../../types/social";
import Button from "../ui/Button";

type ReportDialogProps = {
  title: string;
  onClose: () => void;
  onSubmit: (reason: ReportReason, details?: string) => Promise<void>;
};

const ReportDialog = ({ title, onClose, onSubmit }: ReportDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<ReportReason>("spam");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await onSubmit(reason, details.trim() || undefined);
      setDone(true);
    } catch (err) {
      setError(
        getErrorMessage(err, "Não foi possível enviar a denúncia."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="m-auto w-[min(92vw,440px)] rounded-xl border border-line bg-card p-6 backdrop:bg-black/40"
    >
      <h3 className="text-lg font-semibold text-ink">{title}</h3>

      {done ? (
        <div className="mt-4 flex flex-col gap-4">
          <p role="status" className="text-sm text-ink-muted">
            Denúncia enviada. Obrigado por ajudar a manter a FABRIX segura.
          </p>
          <Button fullWidth onClick={onClose}>
            Fechar
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink">
            Motivo
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReason)}
              className="h-12 rounded-lg border border-line bg-card px-3 text-sm font-normal"
            >
              {(Object.keys(REPORT_REASON_LABELS) as ReportReason[]).map(
                (key) => (
                  <option key={key} value={key}>
                    {REPORT_REASON_LABELS[key]}
                  </option>
                ),
              )}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink">
            Detalhes (opcional)
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={2000}
              rows={3}
              className="rounded-lg border border-line bg-card p-3 text-sm font-normal"
            />
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
            >
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <Button variant="secondary" fullWidth onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" fullWidth disabled={submitting}>
              {submitting ? "Enviando..." : "Denunciar"}
            </Button>
          </div>
        </form>
      )}
    </dialog>
  );
};

export default ReportDialog;
