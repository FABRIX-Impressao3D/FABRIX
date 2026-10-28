import { Ban } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../lib/api";
import { formatDateTime } from "../../lib/format";
import { blockUser, unblockUser } from "../../services/adminService";
import type { AdminUserDetail } from "../../types/admin";
import Button from "../ui/Button";
import TextArea from "../ui/TextArea";

const cardClass = "rounded-xl border border-line bg-card p-6";

type AccountBlockPanelProps = {
  user: AdminUserDetail;
  onChanged: (message: string) => void;
};

// <dialog> nativo: foco preso no modal e Esc para fechar.
const BlockConfirmDialog = ({
  user,
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  user: AdminUserDetail;
  busy: boolean;
  error: string | null;
  onConfirm: (text: string) => void;
  onCancel: () => void;
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const blocking = !user.blockedAt;

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="bloqueio-conta-titulo"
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
        <h2 id="bloqueio-conta-titulo" className="text-2xl font-semibold">
          {blocking
            ? `Bloquear a conta de ${user.name}?`
            : `Desbloquear a conta de ${user.name}?`}
        </h2>
        <p className="text-[15px] text-ink-muted">
          {blocking
            ? "A pessoa perde o acesso na hora e é avisada por e-mail com o motivo. Se for vendedora, os modelos saem das vendas. Nada é apagado."
            : "A pessoa volta a entrar e é avisada por e-mail. Se o papel de vendedor foi tirado pelo bloqueio, ele é devolvido."}
        </p>
        <TextArea
          label={blocking ? "Motivo *" : "Observação (opcional)"}
          rows={4}
          maxLength={500}
          value={text}
          disabled={busy}
          placeholder={
            blocking
              ? "Por que a conta está sendo bloqueada. A pessoa verá este texto."
              : "Fica só no registro de atividade da equipe."
          }
          onChange={(event) => setText(event.target.value)}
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
          <Button disabled={busy} onClick={() => onConfirm(text.trim())}>
            {busy
              ? "Aplicando..."
              : blocking
                ? "Bloquear conta"
                : "Desbloquear conta"}
          </Button>
        </div>
      </div>
    </dialog>
  );
};

const AccountBlockPanel = ({ user, onChanged }: AccountBlockPanelProps) => {
  const { user: me } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const blocked = Boolean(user.blockedAt);
  const isSelf = me?.id === user.id;
  const cannotBlock = isSelf || (!blocked && user.isAdmin);

  const close = () => {
    setOpen(false);
    setError(null);
  };

  const handleConfirm = async (text: string) => {
    if (!blocked && !text) {
      setError("Informe o motivo: ele é enviado à pessoa.");
      return;
    }

    setBusy(true);
    setError(null);

    try {
      if (blocked) {
        await unblockUser(user.id, text);
        onChanged("Conta desbloqueada. A pessoa foi avisada por e-mail.");
      } else {
        await blockUser(user.id, text);
        onChanged("Conta bloqueada. A pessoa foi avisada por e-mail.");
      }
      setOpen(false);
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível alterar a conta."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`${cardClass} flex flex-col gap-3`}>
      <h2 className="text-xl font-semibold text-ink">Bloqueio da conta</h2>
      {blocked ? (
        <p className="text-[13px] text-ink-muted">
          Bloqueada em {formatDateTime(user.blockedAt!)}.
          {user.blockedReason && ` Motivo: ${user.blockedReason}`}
        </p>
      ) : (
        <p className="text-[13px] text-ink-muted">
          {isSelf
            ? "Você não pode bloquear a própria conta."
            : user.isAdmin
              ? "Administradores não podem ser bloqueados: remova o acesso de administrador antes."
              : "Impede o login, as compras e as vendas. Compras já pagas e impressões em andamento seguem; nada é apagado."}
        </p>
      )}
      {!cannotBlock && (
        <Button
          fullWidth
          variant={blocked ? "primary" : "secondary"}
          onClick={() => setOpen(true)}
        >
          {blocked ? "Desbloquear conta" : "Bloquear conta"}
        </Button>
      )}
      {open && (
        <BlockConfirmDialog
          user={user}
          busy={busy}
          error={error}
          onConfirm={handleConfirm}
          onCancel={close}
        />
      )}
    </section>
  );
};

export default AccountBlockPanel;
