import { AlertTriangle } from "lucide-react";
import { useState, type ReactNode, type SubmitEvent } from "react";
import { Link } from "react-router";
import { getErrorMessage } from "../../lib/api";
import {
  approveModel,
  rejectModel,
  restoreModel,
  suspendModel,
} from "../../services/adminService";
import type { AdminModelDetail } from "../../types/admin";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import TextArea from "../ui/TextArea";

type Decision = "approve" | "reject";

const cardClass =
  "flex flex-col gap-4 rounded-xl border border-line bg-card p-6";
const selectClass =
  "h-12 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

type ModelDecisionPanelProps = {
  model: AdminModelDetail;
  onChanged: (message: string) => void;
};

const ModelDecisionPanel = ({ model, onChanged }: ModelDecisionPanelProps) => {
  const [decision, setDecision] = useState<Decision>("approve");
  const [note, setNote] = useState("");
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<void>, message: string) => {
    setBusy(true);
    setError(null);

    try {
      await action();
      setNote("");
      setChecked(false);
      onChanged(message);
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível registrar a decisão."));
    } finally {
      setBusy(false);
    }
  };

  const handleReview = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = note.trim();

    if (decision === "reject" && !text) {
      setError("Escreva a observação: ela explica ao criador o que ajustar.");
      return;
    }

    void run(
      decision === "approve"
        ? () => approveModel(model.id, text || null)
        : () => rejectModel(model.id, text),
      decision === "approve"
        ? "Modelo aprovado e publicado. O criador foi avisado."
        : "Modelo rejeitado. O criador verá a observação e poderá reenviar.",
    );
  };

  const handleSuspend = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    void run(
      () => suspendModel(model.id, note.trim()),
      "Modelo suspenso: saiu do catálogo. O criador foi avisado.",
    );
  };

  const errorBox = error && (
    <p
      role="alert"
      className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
    >
      {error}
    </p>
  );

  // Denúncias pendentes pesam na decisão: aparecem em qualquer estado.
  const reportsWarning = model.openReports > 0 && (
    <Link
      to="/admin/denuncias"
      className="flex items-start gap-2 rounded-lg bg-warning-soft px-4 py-3 text-[13px] text-warning"
    >
      <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />
      <span>
        <strong className="font-semibold">
          {model.openReports}{" "}
          {model.openReports === 1
            ? "denúncia pendente"
            : "denúncias pendentes"}
        </strong>{" "}
        contra este modelo. Ver denúncias →
      </span>
    </Link>
  );

  let content: ReactNode;

  if (model.status === "pending_review") {
    content = (
      <form onSubmit={handleReview} className={cardClass}>
        <h2 className="text-xl font-semibold text-ink">Decisão</h2>
        {reportsWarning}

        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Decisão *
          <select
            value={decision}
            disabled={busy}
            onChange={(event) => setDecision(event.target.value as Decision)}
            className={selectClass}
          >
            <option value="approve">Aprovar e publicar</option>
            <option value="reject">Rejeitar e pedir ajustes</option>
          </select>
        </label>

        <TextArea
          label={
            decision === "reject"
              ? "Observação para o criador *"
              : "Observação para o criador (opcional)"
          }
          rows={4}
          maxLength={500}
          value={note}
          disabled={busy}
          placeholder={
            decision === "reject"
              ? "O que precisa ser ajustado para nova análise."
              : "Ex.: fotos e arquivo conferidos, publicado em Iluminação."
          }
          onChange={(event) => setNote(event.target.value)}
        />

        <Checkbox
          label="Conferi arquivo, fotos, licença e a observação ao criador."
          checked={checked}
          required
          disabled={busy}
          onChange={(event) => setChecked(event.target.checked)}
        />

        {errorBox}

        <Button type="submit" fullWidth disabled={busy}>
          {busy
            ? "Registrando..."
            : decision === "approve"
              ? "Aprovar e publicar"
              : "Rejeitar e pedir ajustes"}
        </Button>
        <p className="text-xs text-ink-muted">
          Rejeitar exige observação: ela é enviada ao criador junto com o pedido
          de ajustes.
        </p>
      </form>
    );
  } else if (model.status === "published") {
    content = (
      <form onSubmit={handleSuspend} className={cardClass}>
        <h2 className="text-xl font-semibold text-ink">Modelo já publicado</h2>
        <p className="text-[13px] text-ink-muted">
          Suspender tira o modelo do catálogo sem apagar compras já feitas.
          Restaurar o devolve ao catálogo.
        </p>
        {reportsWarning}
        <TextArea
          label="Motivo da suspensão *"
          rows={3}
          maxLength={500}
          value={note}
          required
          disabled={busy}
          placeholder="O criador recebe este texto."
          onChange={(event) => setNote(event.target.value)}
        />
        {errorBox}
        <Button type="submit" variant="secondary" fullWidth disabled={busy}>
          {busy ? "Suspendendo..." : "Suspender modelo"}
        </Button>
      </form>
    );
  } else if (model.status === "suspended") {
    content = (
      <section className={cardClass}>
        <h2 className="text-xl font-semibold text-ink">Modelo suspenso</h2>
        <p className="text-[13px] text-ink-muted">
          Fora do catálogo. Quem já comprou continua baixando.
        </p>
        {reportsWarning}
        {errorBox}
        <Button
          fullWidth
          disabled={busy}
          onClick={() =>
            void run(
              () => restoreModel(model.id),
              "Modelo restaurado: voltou ao catálogo.",
            )
          }
        >
          {busy ? "Restaurando..." : "Restaurar modelo"}
        </Button>
      </section>
    );
  } else {
    content = (
      <section className={cardClass}>
        <h2 className="text-xl font-semibold text-ink">Modelo rejeitado</h2>
        <p className="text-[13px] text-ink-muted">
          Aguardando o criador corrigir e reenviar. O novo envio volta para a
          fila de análise.
        </p>
      </section>
    );
  }

  return content;
};

export default ModelDecisionPanel;
