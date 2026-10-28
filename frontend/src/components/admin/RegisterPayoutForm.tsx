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
import TextField from "../ui/TextField";

type RegisterPayoutFormProps = {
  row: PayoutSummaryRow;
  onRegistered: (message: string) => void;
  onRefresh: () => void;
  onCancel: () => void;
};

const RegisterPayoutForm = ({
  row,
  onRegistered,
  onRefresh,
  onCancel,
}: RegisterPayoutFormProps) => {
  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amount = formatPrice(row.availableCents);
  const pixType = row.pixKeyType ? PIX_LABELS[row.pixKeyType] : "—";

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
    setBusy(true);
    setError(null);

    try {
      await createPayout({
        sellerId: row.sellerId,
        expectedAmountCents: row.availableCents,
        note: note.trim() || null,
      });
      onRegistered(
        `Repasse de ${amount} registrado. O saldo foi zerado e o vendedor, avisado.`,
      );
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível registrar o repasse."));
      setConfirmed(false);
      setBusy(false);
      // 409 = o saldo mudou: recarrega o resumo para mostrar o valor novo.
      onRefresh();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6"
    >
      <h2 className="text-xl font-semibold text-ink">Dados da transferência</h2>

      <TextField label="Valor do repasse" value={amount} readOnly />

      <div className="flex flex-col gap-1.5">
        <TextField
          label={`Chave Pix (${pixType})`}
          value={row.pixKey ?? ""}
          readOnly
        />
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 self-start text-[13px] font-semibold text-action"
        >
          <Copy size={14} aria-hidden />
          {copied ? "Chave copiada" : "Copiar chave"}
        </button>
      </div>

      <TextArea
        label="Observação"
        rows={3}
        maxLength={500}
        value={note}
        disabled={busy}
        placeholder="Ex.: Pix enviado às 10h20, identificador E2E da transação."
        onChange={(event) => setNote(event.target.value)}
      />

      <Checkbox
        label="Confirmo que o Pix foi enviado para a chave acima."
        checked={confirmed}
        required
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

      <Button type="submit" fullWidth disabled={busy}>
        {busy ? "Registrando..." : "Registrar repasse"}
      </Button>
      <Button
        type="button"
        variant="secondary"
        fullWidth
        disabled={busy}
        onClick={onCancel}
      >
        Cancelar
      </Button>
    </form>
  );
};

export default RegisterPayoutForm;
