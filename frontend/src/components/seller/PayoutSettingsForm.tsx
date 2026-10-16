import { useState, type SubmitEvent } from "react";
import { getErrorMessage } from "../../lib/api";
import { savePayoutSettings } from "../../services/sellerService";
import type { PayoutSettings, PixKeyType } from "../../types/seller";
import { PIX_LABELS, PIX_TYPES } from "../../lib/pixKeyType";
import Button from "../ui/Button";
import TextField from "../ui/TextField";

const PayoutSettingsForm = ({
  initial,
}: {
  initial: PayoutSettings | null;
}) => {
  const [pixKeyType, setPixKeyType] = useState<PixKeyType>(
    initial?.pixKeyType ?? "cpf",
  );
  const [pixKey, setPixKey] = useState(initial?.pixKey ?? "");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!pixKey.trim()) {
      setFeedback({ ok: false, text: "Informe a chave Pix." });
      return;
    }

    setBusy(true);
    setFeedback(null);

    try {
      await savePayoutSettings({ pixKeyType, pixKey: pixKey.trim() });
      setFeedback({ ok: true, text: "Chave Pix salva." });
    } catch (err) {
      setFeedback({
        ok: false,
        text: getErrorMessage(err, "Não foi possível salvar a chave Pix."),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 rounded-xl border border-line bg-card p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold text-ink">Chave Pix</h2>
        <p className="text-[13px] text-ink-muted">
          É para ela que a Fabrix envia os seus repasses.
        </p>
      </div>

      <div className="grid grid-cols-[200px_1fr] items-end gap-4">
        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Tipo da chave
          <select
            value={pixKeyType}
            onChange={(event) =>
              setPixKeyType(event.target.value as PixKeyType)
            }
            className="h-12 rounded-lg border border-line bg-card px-3.5 text-sm text-ink"
          >
            {PIX_TYPES.map((type) => (
              <option key={type} value={type}>
                {PIX_LABELS[type]}
              </option>
            ))}
          </select>
        </label>

        <TextField
          label="Chave Pix"
          value={pixKey}
          onChange={(event) => setPixKey(event.target.value)}
          autoComplete="off"
        />
      </div>

      {feedback && (
        <p
          role={feedback.ok ? "status" : "alert"}
          className={`rounded-lg px-4 py-3 text-[13px] font-semibold ${
            feedback.ok
              ? "bg-success-soft text-success"
              : "bg-warning-soft text-warning"
          }`}
        >
          {feedback.text}
        </p>
      )}

      <div>
        <Button type="submit" disabled={busy}>
          {busy ? "Salvando..." : "Salvar chave Pix"}
        </Button>
      </div>
    </form>
  );
};

export default PayoutSettingsForm;
