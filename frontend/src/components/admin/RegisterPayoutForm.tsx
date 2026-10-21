import { Copy } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { getErrorMessage } from "../../lib/api";
import { formatPrice } from "../../lib/format";
import { PIX_LABELS } from "../../lib/pixKeyType";
import { createPayout } from "../../services/adminService";
import type { PayoutSummaryRow } from "../../types/admin";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import TextArea from "../ui/TextArea";

type RegisterPayoutFormProps = {
  row: PayoutSummaryRow;
  onRegistered: (message: string) => void;
  onRefresh: () => void;
};

const RegisterPayoutForm = ({
  row,
  onRegistered,
  onRefresh,
}: RegisterPayoutFormProps) => {
  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amount = formatPrice(row.availableCents);

  const handleCopy = async () => {
    if (!row.pixKey) return;
    try {
      await navigator.clipboard.writeText(row.pixKey);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!confirmed) {
      setError(`Confirme que já fez o Pix de ${amount}.`);
      return;
    }

    setBusy(true);

    try {
      await createPayout({
        sellerId: row.sellerId,
        expectedAmountCents: row.availableCents,
        note: note.trim() || null,
      });
      onRegistered(
        `Repasse de ${amount} para ${row.name} registrado. O vendedor foi avisado.`,
      );
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível registrar o repasse."));
      setConfirmed(false);
      setBusy(false);
      onRefresh();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-6">
      <div className="flex flex-col gap-3">
        <p className="text-sm text-ink-muted">Valor a pagar</p>
        <p className="text-2xl font-bold text-ink">{amount}</p>
        <p className="text-sm text-ink-muted">
          Chave Pix ({row.pixKeyType ? PIX_LABELS[row.pixKeyType] : "—"})
        </p>
        <div className="flex items-center gap-3">
          <span className="font-semibold break-all text-ink">{row.pixKey}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1 text-[13px] font-semibold text-action"
          >
            <Copy size={14} aria-hidden />
            {copied ? "Copiada" : "Copiar"}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <TextArea
          label="Observação (opcional)"
          rows={3}
          maxLength={500}
          value={note}
          disabled={busy}
          placeholder="Ex.: identificador da transação Pix."
          onChange={(event) => setNote(event.target.value)}
        />
        <Checkbox
          label={`Já fiz o Pix de ${amount} para esta chave.`}
          checked={confirmed}
          disabled={busy}
          onChange={(event) => setConfirmed(event.target.checked)}
        />
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
          >
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? "Registrando..." : "Registrar repasse"}
        </Button>
      </div>
    </form>
  );
};

export default RegisterPayoutForm;
