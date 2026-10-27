import { useState, type SubmitEvent } from "react";
import { getErrorMessage } from "../../lib/api";
import { reviewReport, suspendModel } from "../../services/adminService";
import type {
  ContentReportDetail,
  ReportReviewResult,
  ReportTarget,
} from "../../types/admin";
import { REPORT_REASON_LABELS, type ReportReason } from "../../types/social";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import TextArea from "../ui/TextArea";

const cardClass = "rounded-xl border border-line bg-card p-6";
const selectClass =
  "h-12 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

// O motivo de suspensão de modelo aceita no máximo 500 caracteres no backend.
const SUSPEND_NOTE_LIMIT = 500;

type Action = "remove" | "uphold" | "dismiss";

const getActions = (
  target: ReportTarget | null,
): { value: Action; label: string }[] => {
  const isModel = target?.type === "model";
  const canRemove =
    (target?.type === "comment" && target.status === "active") ||
    (target?.type === "model" && target.status === "published") ||
    (target?.type === "message" && !target.deleted);

  const removeLabel = isModel
    ? "Suspender modelo"
    : target?.type === "message"
      ? "Remover mensagem"
      : "Remover comentário";

  return [
    ...(canRemove ? [{ value: "remove" as const, label: removeLabel }] : []),
    {
      value: "uphold",
      label: isModel ? "Procedente, sem suspender" : "Procedente, sem remover",
    },
    { value: "dismiss", label: "Não procedente (manter conteúdo)" },
  ];
};

const successMessage = (
  action: Action,
  target: ReportTarget | null,
  result: ReportReviewResult,
) => {
  if (action === "dismiss") {
    return "Denúncia registrada como não procedente. O conteúdo continua no ar.";
  }
  if (action === "uphold") {
    return "Denúncia registrada como procedente. O conteúdo continua no ar.";
  }
  if (target?.type === "model") {
    return "Denúncia procedente. O modelo foi suspenso e o vendedor foi avisado.";
  }
  if (target?.type === "message") {
    return `Denúncia procedente. ${
      result.contentHidden
        ? "A mensagem foi removida da conversa para os dois."
        : "A mensagem já tinha sido apagada."
    }`;
  }

  const related =
    result.relatedReportsResolved > 0
      ? ` Outras ${result.relatedReportsResolved} denúncia(s) do mesmo comentário foram resolvidas juntas.`
      : "";

  return `Denúncia procedente. ${
    result.contentHidden
      ? "O comentário foi ocultado e o autor foi avisado."
      : "O comentário já estava oculto."
  }${related}`;
};

const authorFeedback = (
  action: Action,
  target: ReportTarget | null,
  reason: ReportReason,
) => {
  if (action !== "remove") return "Nenhum aviso: o conteúdo continua no ar.";
  if (target?.type === "message") {
    return "Sem aviso: a mensagem some da conversa. Para impedir novas mensagens, quem denunciou pode bloquear.";
  }
  return target?.type === "model"
    ? "Aviso de modelo suspenso, com a justificativa acima."
    : `Aviso de comentário ocultado, com o motivo “${REPORT_REASON_LABELS[reason]}”. Não inclui dados de quem denunciou.`;
};

type ReportDecisionProps = {
  report: ContentReportDetail;
  onDecided: (message: string) => void;
};

const ReportDecision = ({ report, onDecided }: ReportDecisionProps) => {
  const actions = getActions(report.target);
  const [action, setAction] = useState<Action>(actions[0].value);
  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const suspendsModel = action === "remove" && report.target?.type === "model";

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const resolutionNote = note.trim();

    if (!resolutionNote) {
      setError("Escreva a justificativa da decisão.");
      return;
    }
    if (suspendsModel && resolutionNote.length > SUSPEND_NOTE_LIMIT) {
      setError(
        `Para suspender o modelo, a justificativa pode ter no máximo ${SUSPEND_NOTE_LIMIT} caracteres.`,
      );
      return;
    }
    if (!confirmed) {
      setError("Confirme que revisou a decisão antes de concluir.");
      return;
    }

    setBusy(true);

    let result: ReportReviewResult;
    try {
      result = await reviewReport(report.id, {
        status: action === "dismiss" ? "dismissed" : "reviewed",
        resolutionNote,
        hideContent: action === "remove",
      });
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível registrar a decisão."));
      setBusy(false);
      return;
    }

    // A denúncia já foi registrada: se a suspensão falhar, avisa sem desfazer.
    if (suspendsModel && report.target) {
      try {
        await suspendModel(report.target.id, resolutionNote);
      } catch (err) {
        onDecided(
          `Denúncia registrada, mas o modelo não foi suspenso: ${getErrorMessage(err, "erro inesperado")}`,
        );
        return;
      }
    }

    onDecided(successMessage(action, report.target, result));
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <section className={`${cardClass} flex flex-col gap-4`}>
        <h2 className="text-xl font-semibold text-ink">
          Decisão sobre o conteúdo
        </h2>

        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Ação *
          <select
            value={action}
            disabled={busy}
            onChange={(event) => setAction(event.target.value as Action)}
            className={selectClass}
          >
            {actions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <TextArea
          label="Justificativa *"
          rows={5}
          maxLength={suspendsModel ? SUSPEND_NOTE_LIMIT : 2000}
          value={note}
          disabled={busy}
          placeholder="Por que esta decisão. Fica registrada na denúncia e é enviada ao denunciante."
          onChange={(event) => setNote(event.target.value)}
        />
      </section>

      <section className={`${cardClass} flex flex-col gap-3`}>
        <h2 className="text-xl font-semibold text-ink">
          O que cada parte recebe
        </h2>
        <p className="text-sm font-semibold text-ink">Denunciante</p>
        <p className="text-[13px] text-ink-muted">
          Aviso de denúncia analisada (
          {action === "dismiss" ? "não procedente" : "procedente"}), com a
          justificativa acima. Escreva o texto pensando em quem vai lê-lo.
        </p>
        <p className="text-sm font-semibold text-ink">
          {report.target?.type === "model"
            ? "Vendedor"
            : report.target?.type === "message"
              ? "Autor da mensagem"
              : "Autor do comentário"}
        </p>
        <p className="text-[13px] text-ink-muted">
          {authorFeedback(action, report.target, report.reason)}
        </p>
        <p className="text-xs text-ink-muted">
          Os avisos chegam pelas notificações da conta.
        </p>
      </section>

      <Checkbox
        label="Revisei a ação e a justificativa, sem expor o denunciante."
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

      <Button type="submit" fullWidth disabled={busy}>
        {busy ? "Registrando..." : "Concluir análise"}
      </Button>
    </form>
  );
};

export default ReportDecision;
