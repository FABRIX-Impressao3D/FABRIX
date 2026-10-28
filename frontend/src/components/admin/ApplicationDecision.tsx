import { useState } from "react";
import { getErrorMessage } from "../../lib/api";
import {
  approveSellerApplication,
  rejectSellerApplication,
} from "../../services/adminService";
import type { SellerApplication } from "../../types/sellerApplication";
import Button from "../ui/Button";
import TextArea from "../ui/TextArea";
import { useConfirm } from "../../contexts/ConfirmContext";

const cardClass = "rounded-xl border border-line bg-card p-6";
const selectClass =
  "h-12 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

type Decision = "approve" | "adjust";

type ApplicationDecisionProps = {
  application: SellerApplication;
  onDecided: (message: string) => void;
};

const ApplicationDecision = ({
  application,
  onDecided,
}: ApplicationDecisionProps) => {
  const [decision, setDecision] = useState<Decision>("approve");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = useConfirm();

  const firstName = application.user?.name.split(" ")[0] ?? "Solicitante";

  const handleSubmit = async () => {
    setError(null);

    if (decision === "adjust" && !reason.trim()) {
      setError("Escreva a justificativa: ela é enviada ao solicitante.");
      return;
    }
    if (
      decision === "approve" &&
      !(await confirm({
        title: `Aprovar ${application.storeName} como vendedor?`,
        message: "A pessoa passa a poder cadastrar modelos e recebe um aviso.",
        confirmLabel: "Aprovar vendedor",
      }))
    ) {
      return;
    }

    setBusy(true);

    try {
      if (decision === "approve") {
        await approveSellerApplication(application.id);
        onDecided("Solicitação aprovada. O usuário já pode publicar modelos.");
      } else {
        await rejectSellerApplication(application.id, reason.trim());
        onDecided(
          "Ajustes solicitados. O solicitante verá a justificativa e poderá reenviar.",
        );
      }
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível registrar a decisão."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className={`${cardClass} flex flex-col gap-4`}>
        <h2 className="text-xl font-semibold text-ink">
          Decisão da solicitação
        </h2>

        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Decisão *
          <select
            value={decision}
            disabled={busy}
            onChange={(event) => setDecision(event.target.value as Decision)}
            className={selectClass}
          >
            <option value="approve">Aprovar solicitação</option>
            <option value="adjust">Solicitar ajustes</option>
          </select>
        </label>

        {decision === "adjust" && (
          <TextArea
            label="Justificativa *"
            rows={5}
            maxLength={2000}
            value={reason}
            disabled={busy}
            placeholder="O que precisa ser corrigido antes de reenviar."
            onChange={(event) => setReason(event.target.value)}
          />
        )}

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
          >
            {error}
          </p>
        )}

        <Button fullWidth disabled={busy} onClick={handleSubmit}>
          {busy
            ? "Registrando..."
            : decision === "approve"
              ? "Aprovar solicitação"
              : "Solicitar ajustes"}
        </Button>
      </section>

      <section className={`${cardClass} flex flex-col gap-3`}>
        <h2 className="text-xl font-semibold text-ink">
          Prévia do retorno ao solicitante
        </h2>
        <p className="text-sm font-semibold text-ink">
          {decision === "approve"
            ? `${application.storeName}, bem-vindo à Fabrix`
            : `${application.storeName} precisa de ajustes`}
        </p>
        <p className="text-[13px] whitespace-pre-line text-ink-muted">
          {decision === "approve"
            ? `${firstName}, seu acesso de vendedor foi liberado. Você já pode cadastrar modelos.`
            : reason.trim() ||
              "A justificativa aparece aqui enquanto você escreve."}
        </p>
        <p className="text-xs text-ink-muted">
          Destino: tela “Venda na Fabrix” do solicitante.
        </p>
      </section>
    </>
  );
};

export default ApplicationDecision;
