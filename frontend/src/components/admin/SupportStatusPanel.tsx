import { Mail } from "lucide-react";
import { useState } from "react";
import { getErrorMessage } from "../../lib/api";
import {
  SUPPORT_STATUS_INFO,
  SUPPORT_SUBJECT_LABELS,
} from "../../lib/supportStatus";
import { updateSupportRequest } from "../../services/adminService";
import type {
  AdminSupportRequestDetail,
  SupportRequestStatus,
} from "../../types/support";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import TextArea from "../ui/TextArea";

type Transition = { to: SupportRequestStatus; label: string; done: string };

// A primeira ação de cada status é a principal.
const TRANSITIONS: Record<SupportRequestStatus, Transition[]> = {
  open: [
    {
      to: "answered",
      label: "Marcar como respondido",
      done: "Chamado marcado como respondido.",
    },
    {
      to: "closed",
      label: "Encerrar sem resposta",
      done: "Chamado encerrado.",
    },
  ],
  answered: [
    { to: "closed", label: "Encerrar chamado", done: "Chamado encerrado." },
    { to: "open", label: "Reabrir", done: "Chamado reaberto." },
  ],
  closed: [{ to: "open", label: "Reabrir", done: "Chamado reaberto." }],
};

type SupportStatusPanelProps = {
  request: AdminSupportRequestDetail;
  onChanged: (message: string) => void;
};

const SupportStatusPanel = ({ request, onChanged }: SupportStatusPanelProps) => {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const info = SUPPORT_STATUS_INFO[request.status];

  // Mesmo "[protocolo]" do e-mail que a equipe recebeu: a resposta segue na
  // mesma conversa.
  const mailto = `mailto:${request.email}?subject=${encodeURIComponent(
    `Re: [${request.protocol}] ${SUPPORT_SUBJECT_LABELS[request.subject]}`,
  )}`;

  const change = async ({ to, done }: Transition) => {
    setBusy(true);
    setError(null);

    try {
      await updateSupportRequest(request.id, {
        status: to,
        note: note.trim() || null,
      });
      setNote("");
      onChanged(done);
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível atualizar o chamado."));
    } finally {
      setBusy(false);
    }
  };

  return (
    
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-ink">Atendimento</h2>
        <Badge tone={info.tone}>{info.label}</Badge>
      </div>
      <p className="text-[13px] text-ink-muted">{info.hint}</p>

      <Button
        variant="secondary"
        fullWidth
        icon={<Mail size={18} aria-hidden />}
        onClick={() => {
          window.location.href = mailto;
        }}
      >
        Responder por e-mail
      </Button>

      <div className="h-px bg-line" />

      <TextArea
        label="Observação interna (opcional)"
        rows={3}
        maxLength={500}
        value={note}
        disabled={busy}
        placeholder="Ex.: prazo de entrega explicado. Não inclua dados pessoais."
        onChange={(event) => setNote(event.target.value)}
      />

      {error && (
        <p role="alert" className="text-xs font-semibold text-warning">
          {error}
        </p>
      )}

      {TRANSITIONS[request.status].map((transition, index) => (
        <Button
          key={transition.to}
          variant={index === 0 ? "primary" : "secondary"}
          fullWidth
          disabled={busy}
          onClick={() => change(transition)}
        >
          {transition.label}
        </Button>
      ))}

      <p className="text-xs text-ink-muted">
        Cada mudança fica no histórico do chamado e na Atividade do painel.
      </p>
    </section>
  );
};

export default SupportStatusPanel;