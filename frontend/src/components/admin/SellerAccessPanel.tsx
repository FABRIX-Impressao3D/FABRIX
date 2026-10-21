import { useState } from "react";
import { Link } from "react-router";
import { getErrorMessage } from "../../lib/api";
import { restoreSeller, revokeSeller } from "../../services/adminService";
import type { AdminUserDetail } from "../../types/admin";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import TextArea from "../ui/TextArea";

const cardClass = "rounded-xl border border-line bg-card p-6";

type SellerAccessPanelProps = {
  user: AdminUserDetail;
  onChanged: (message: string) => void;
};

const SellerAccessPanel = ({ user, onChanged }: SellerAccessPanelProps) => {
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canRevoke = user.sellerAuthorized;
  const canRestore = !user.sellerAuthorized && user.hasApprovedApplication;
  const application = user.sellerApplication;

  const handleConfirm = async () => {
    setError(null);

    if (canRevoke && !reason.trim()) {
      setError("Informe o motivo: ele é enviado ao vendedor.");
      return;
    }
    if (!confirmed) {
      setError("Confirme que conferiu a conta e o impacto da alteração.");
      return;
    }

    setBusy(true);

    try {
      if (canRevoke) {
        await revokeSeller(user.id, reason.trim());
        onChanged(
          "Acesso de vendedor revogado. Os modelos saíram do catálogo e o vendedor foi avisado.",
        );
      } else {
        await restoreSeller(user.id);
        onChanged(
          "Acesso de vendedor restaurado. Os modelos publicados voltaram ao catálogo.",
        );
      }
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível alterar o acesso."));
      setBusy(false);
    }
  };

  if (!canRevoke && !canRestore) {
    return (
      <section className={`${cardClass} flex flex-col gap-3`}>
        <h2 className="text-xl font-semibold text-ink">Papel de vendedor</h2>
        <p className="text-[13px] text-ink-muted">
          Esta conta nunca foi aprovada como vendedora. O papel só é liberado
          pela análise de uma solicitação.
        </p>
        {application?.status === "pending" && (
          <Link
            to={`/admin/vendedores/${application.id}`}
            className="text-[13px] font-semibold text-action"
          >
            Analisar solicitação pendente →
          </Link>
        )}
      </section>
    );
  }

  return (
    <section className={`${cardClass} flex flex-col gap-4`}>
      <h2 className="text-xl font-semibold text-ink">
        {canRevoke
          ? "Revogar acesso de vendedor"
          : "Restaurar acesso de vendedor"}
      </h2>
      <p className="text-[13px] text-ink-muted">
        {canRevoke
          ? "Os modelos saem do catálogo e as vendas param na hora. Quem já comprou continua baixando. Compras e histórico da conta não são apagados."
          : "A conta volta a vender com a loja aprovada antes. Modelos publicados reaparecem no catálogo."}
      </p>

      {canRevoke && (
        <TextArea
          label="Motivo da alteração *"
          rows={4}
          maxLength={500}
          value={reason}
          disabled={busy}
          placeholder="Descreva a razão e a base da decisão."
          onChange={(event) => setReason(event.target.value)}
        />
      )}

      <Checkbox
        label="Conferi a conta, o motivo e o impacto da alteração."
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

      <Button
        fullWidth
        variant={canRevoke ? "secondary" : "primary"}
        disabled={busy}
        onClick={handleConfirm}
      >
        {busy
          ? "Aplicando..."
          : canRevoke
            ? "Revogar acesso"
            : "Restaurar acesso"}
      </Button>
    </section>
  );
};

export default SellerAccessPanel;
