import { useState } from "react";
import { getErrorMessage } from "../../lib/api";
import { formatDateTime, formatPrice } from "../../lib/format";
import {
  approveModel,
  getModelFileUrl,
  rejectModel,
  restoreModel,
  suspendModel,
} from "../../services/adminService";
import type { AdminModel } from "../../types/admin";
import Button from "../ui/Button";
import TextArea from "../ui/TextArea";

type Decision = "approve" | "reject" | "suspend" | "restore";

const MESSAGES: Record<Decision, string> = {
  approve: "Modelo aprovado e publicado. O vendedor foi avisado.",
  reject: "Modelo recusado. O vendedor verá o motivo e poderá corrigir.",
  suspend: "Modelo suspenso: saiu do catálogo. O vendedor foi avisado.",
  restore: "Modelo restaurado: voltou ao catálogo.",
};

type ModelReviewPanelProps = {
  model: AdminModel;
  onChanged: (message: string) => void;
};

const ModelReviewPanel = ({ model, onChanged }: ModelReviewPanelProps) => {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async () => {
    setError(null);
    try {
      window.location.assign(await getModelFileUrl(model.id));
    } catch (err) {
      setError(
        getErrorMessage(err, "Não foi possível gerar o link do arquivo."),
      );
    }
  };

  const run = async (decision: Decision) => {
    setError(null);

    const needsReason = decision === "reject" || decision === "suspend";
    if (needsReason && !reason.trim()) {
      setError("Escreva o motivo: ele é enviado ao vendedor.");
      return;
    }
    if (
      (decision === "approve" || decision === "restore") &&
      !window.confirm(`Publicar “${model.title}” no catálogo?`)
    ) {
      return;
    }

    setBusy(true);

    try {
      if (decision === "approve") await approveModel(model.id);
      if (decision === "reject") await rejectModel(model.id, reason.trim());
      if (decision === "suspend") await suspendModel(model.id, reason.trim());
      if (decision === "restore") await restoreModel(model.id);
      onChanged(MESSAGES[decision]);
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível registrar a decisão."));
      setBusy(false);
    }
  };

  const reasonField = (label: string) => (
    <TextArea
      label={label}
      rows={4}
      maxLength={500}
      value={reason}
      disabled={busy}
      placeholder="O que motivou a decisão. O vendedor recebe este texto."
      onChange={(event) => setReason(event.target.value)}
    />
  );

  return (
    <div className="grid grid-cols-[1fr_340px] gap-6">
      <div className="flex flex-col gap-3">
        <p className="text-[13px] whitespace-pre-line text-ink">
          {model.description}
        </p>
        <dl className="flex flex-col gap-2 text-[13px]">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Formato do arquivo</dt>
            <dd className="text-ink">{model.fileFormat ?? "—"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Preço</dt>
            <dd className="text-ink">{formatPrice(model.priceCents)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Contato do vendedor</dt>
            <dd className="text-ink">{model.seller?.email ?? "—"}</dd>
          </div>
        </dl>
        {model.reviewNote && (
          <p className="text-[13px] text-ink-muted">
            Última decisão: {model.reviewNote}
            {model.reviewedAt && ` (${formatDateTime(model.reviewedAt)})`}
          </p>
        )}
        <div>
          <Button variant="secondary" onClick={handleDownload}>
            Baixar arquivo
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-line bg-card p-4">
        {model.status === "pending_review" && (
          <>
            {reasonField("Motivo (obrigatório para recusar)")}
            <div className="flex gap-3">
              <Button disabled={busy} onClick={() => run("approve")}>
                Aprovar
              </Button>
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => run("reject")}
              >
                Recusar
              </Button>
            </div>
          </>
        )}

        {model.status === "published" && (
          <>
            {reasonField("Motivo da suspensão *")}
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => run("suspend")}
            >
              Suspender modelo
            </Button>
          </>
        )}

        {model.status === "suspended" && (
          <>
            <p className="text-[13px] text-ink-muted">
              Fora do catálogo. Quem já comprou continua baixando.
            </p>
            <Button disabled={busy} onClick={() => run("restore")}>
              Restaurar modelo
            </Button>
          </>
        )}

        {model.status === "rejected" && (
          <p className="text-[13px] text-ink-muted">
            Aguardando o vendedor corrigir e reenviar para análise.
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
};

export default ModelReviewPanel;
