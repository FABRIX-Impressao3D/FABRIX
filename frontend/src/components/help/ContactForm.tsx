import { CheckCircle2 } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../lib/api";
import { type HelpCategory } from "../../lib/helpContent";
import { sendSupportRequest } from "../../services/supportService";
import type {
  SupportRequestReceipt,
  SupportSubject,
} from "../../types/support";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import TextArea from "../ui/TextArea";
import TextField from "../ui/TextField";
import { SUPPORT_SUBJECT_LABELS } from "../../lib/supportStatus";
import { Link } from "react-router";

const MESSAGE_MIN = 20;
const MESSAGE_MAX = 4000;

const SUBJECTS = Object.entries(SUPPORT_SUBJECT_LABELS).map(
  ([value, label]) => ({ value: value as SupportSubject, label }),
);

const cardClass = "rounded-xl border border-line bg-card p-6";
const selectClass =
  "h-12 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

// null = ainda não editado: vale o dado da conta ou a categoria da página.
type Draft = {
  name: string | null;
  email: string | null;
  subject: SupportSubject | null;
  orderReference: string;
  message: string;
  consent: boolean;
};

const EMPTY_DRAFT: Draft = {
  name: null,
  email: null,
  subject: null,
  orderReference: "",
  message: "",
  consent: false,
};

type ContactFormProps = {
  // Categoria escolhida na central: vira o assunto até a pessoa trocar.
  category: HelpCategory | null;
};

const ContactForm = ({ category }: ContactFormProps) => {
  const { user } = useAuth();
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SupportRequestReceipt | null>(null);

  const name = draft.name ?? user?.name ?? "";
  const email = draft.email ?? user?.email ?? "";
  const subject = draft.subject ?? category ?? "";

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!subject) return;

    setBusy(true);
    setError(null);

    try {
      const result = await sendSupportRequest({
        name: name.trim(),
        email: email.trim(),
        subject,
        orderReference: draft.orderReference.trim() || null,
        message: draft.message.trim(),
        consent: draft.consent,
      });
      setReceipt(result);
      setDraft(EMPTY_DRAFT);
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível enviar sua mensagem."));
    } finally {
      setBusy(false);
    }
  };

  if (receipt) {
    return (
      <section
        id="fale-conosco"
        role="status"
        className={`${cardClass} flex scroll-mt-6 flex-col items-start gap-3`}
      >
        <CheckCircle2 size={28} className="text-success" aria-hidden />
        <h2 className="text-xl font-semibold text-ink">Mensagem enviada</h2>
        <p className="text-[13px] text-ink-muted">
          Seu protocolo é{" "}
          <strong className="font-semibold text-ink">{receipt.protocol}</strong>
          . Enviamos uma confirmação para o seu e-mail, e a resposta chega por
          lá.
        </p>
        <Button variant="secondary" onClick={() => setReceipt(null)}>
          Enviar outra mensagem
        </Button>
      </section>
    );
  }

  return (
    <section
      id="fale-conosco"
      className={`${cardClass} flex scroll-mt-6 flex-col gap-4`}
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold text-ink">Fale com a Fabrix</h2>
        <p className="text-[13px] text-ink-muted">
          Não encontrou a resposta? Conte o que aconteceu.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField
          label="Nome *"
          value={name}
          required
          maxLength={120}
          autoComplete="name"
          disabled={busy}
          onChange={(event) => update("name", event.target.value)}
        />

        <TextField
          label="E-mail *"
          type="email"
          value={email}
          required
          maxLength={254}
          autoComplete="email"
          disabled={busy}
          onChange={(event) => update("email", event.target.value)}
        />

        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Assunto *
          <select
            value={subject}
            required
            disabled={busy}
            onChange={(event) =>
              update("subject", event.target.value as SupportSubject)
            }
            className={selectClass}
          >
            <option value="" disabled>
              Escolha um assunto
            </option>
            {SUBJECTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <TextField
          label="Número do pedido (opcional)"
          value={draft.orderReference}
          maxLength={40}
          placeholder="FBX-1A2B3C4D"
          disabled={busy}
          onChange={(event) => update("orderReference", event.target.value)}
        />

        <div className="flex flex-col gap-1">
          <TextArea
            label="Mensagem *"
            value={draft.message}
            required
            minLength={MESSAGE_MIN}
            maxLength={MESSAGE_MAX}
            placeholder="Descreva sua dúvida com o máximo de detalhes."
            disabled={busy}
            onChange={(event) => update("message", event.target.value)}
          />
          <p className="self-end text-xs text-ink-muted">
            {draft.message.length}/{MESSAGE_MAX}
          </p>
        </div>

        <Checkbox
          label="Autorizo a Fabrix a usar estes dados apenas para responder a este contato."
          checked={draft.consent}
          required
          disabled={busy}
          onChange={(event) => update("consent", event.target.checked)}
        />

        <p className="-mt-2 pl-7 text-xs text-ink-muted">
          Saiba como usamos seus dados na{" "}
          <Link
            to="/privacidade"
            target="_blank"
            className="font-semibold text-action"
          >
            Política de privacidade
          </Link>
          .
        </p>

        {error && (
          <p role="alert" className="text-xs font-semibold text-warning">
            {error}
          </p>
        )}

        <Button type="submit" fullWidth disabled={busy}>
          {busy ? "Enviando..." : "Enviar mensagem"}
        </Button>
      </form>
    </section>
  );
};

export default ContactForm;
