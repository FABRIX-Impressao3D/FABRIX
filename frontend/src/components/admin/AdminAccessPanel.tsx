import { ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../lib/api";
import { setUserAdmin } from "../../services/adminService";
import type { AdminUserDetail } from "../../types/admin";
import Button from "../ui/Button";

const cardClass = "rounded-xl border border-line bg-card p-6";

type AdminAccessPanelProps = {
  user: AdminUserDetail;
  onChanged: (message: string) => void;
};

// <dialog> nativo: foco preso no modal e Esc para fechar.
const ConfirmDialog = ({
  user,
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  user: AdminUserDetail;
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const granting = !user.isAdmin;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="admin-acesso-titulo"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-full max-w-120 rounded-xl border border-line bg-card p-7 text-ink backdrop:bg-navy/50"
    >
      <div className="flex flex-col gap-4">
        <span className="flex size-11 items-center justify-center rounded-full bg-warning-soft text-warning">
          <ShieldCheck size={22} aria-hidden />
        </span>
        <h2 id="admin-acesso-titulo" className="text-2xl font-semibold">
          {granting
            ? `Tornar ${user.name} administrador?`
            : `Remover o acesso de administrador de ${user.name}?`}
        </h2>
        <p className="text-[15px] text-ink-muted">
          {granting
            ? "A conta passa a ver filas, usuários, repasses e demais áreas do painel, e a tomar decisões em nome da Fabrix. A pessoa será avisada por notificação."
            : "A conta perde o acesso ao painel na próxima requisição. Decisões já tomadas continuam no histórico de atividade. A pessoa será avisada por notificação."}
        </p>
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
          <Button disabled={busy} onClick={onConfirm}>
            {busy
              ? "Aplicando..."
              : granting
                ? "Tornar administrador"
                : "Remover acesso"}
          </Button>
        </div>
      </div>
    </dialog>
  );
};

const AdminAccessPanel = ({ user, onChanged }: AdminAccessPanelProps) => {
  const { user: me } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSelf = me?.id === user.id;

  const close = () => {
    setOpen(false);
    setError(null);
  };

  const handleConfirm = async () => {
    setBusy(true);
    setError(null);

    try {
      await setUserAdmin(user.id, !user.isAdmin);
      setOpen(false);
      onChanged(
        user.isAdmin
          ? "Acesso de administrador removido. A pessoa foi avisada."
          : "Agora esta conta é administradora. A pessoa foi avisada.",
      );
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível alterar o acesso."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`${cardClass} flex flex-col gap-3`}>
      <h2 className="text-xl font-semibold text-ink">
        Acesso de administrador
      </h2>
      <p className="text-[13px] text-ink-muted">
        {isSelf
          ? "Você não pode alterar o seu próprio acesso: peça a outro administrador."
          : user.isAdmin
            ? "Esta conta é administradora. Remover o acesso tira o painel dela na hora."
            : "Dar o acesso libera o painel inteiro para esta conta. Use só para a equipe."}
      </p>
      {!isSelf && (
        <Button
          fullWidth
          variant={user.isAdmin ? "secondary" : "primary"}
          onClick={() => setOpen(true)}
        >
          {user.isAdmin ? "Remover administrador" : "Tornar administrador"}
        </Button>
      )}
      {open && (
        <ConfirmDialog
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

export default AdminAccessPanel;
