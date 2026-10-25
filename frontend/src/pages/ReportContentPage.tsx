import { Box, Info } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { useNavigate, useParams } from "react-router";
import Button from "../components/ui/Button";
import Checkbox from "../components/ui/Checkbox";
import Container from "../components/ui/Container";
import Notice from "../components/ui/Notice";
import TextArea from "../components/ui/TextArea";
import useResource from "../hooks/useResource";
import { getErrorMessage } from "../lib/api";
import { formatDateTime, formatPrice } from "../lib/format";
import { participantName } from "../lib/messages";
import { getModel } from "../services/catalogService";
import { getConversation, reportConversation } from "../services/messageService";
import {
  getCommentContext,
  reportComment,
  reportModel,
} from "../services/socialService";
import { REPORT_REASON_LABELS, type ReportReason } from "../types/social";

const cardClass = "rounded-xl border border-line bg-card p-6";
const selectClass =
  "h-12 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

const REASONS = Object.keys(REPORT_REASON_LABELS) as ReportReason[];

type ReportKind = "comentario" | "modelo" | "conversa";

type ContextArg = { kind: ReportKind; id: string };

const KINDS: ReportKind[] = ["comentario", "modelo", "conversa"];

// Comentário, modelo e conversa viram o mesmo formato de contexto para a tela.
const loadContext = async ({ kind, id }: ContextArg, signal: AbortSignal) => {
  if (kind === "conversa") {
    const conversation = await getConversation(id, signal);
    const name = participantName(conversation.otherParticipant);
    const model = conversation.digitalModel;
    return {
      heading: `Conversa com ${name}`,
      byline: `Iniciada em ${formatDateTime(conversation.createdAt)} • ${conversation.messagesCount} mensagens`,
      quote: null,
      model: model && {
        title: model.title,
        thumbnailUrl: model.thumbnailUrl,
        line: `${formatPrice(model.priceCents)} • ${name}`,
      },
      hint: `A denúncia leva à equipe a última mensagem de ${name} e as anteriores da conversa. ${name} não fica sabendo quem denunciou.`,
    };
  }

  if (kind === "comentario") {
    const comment = await getCommentContext(id, signal);
    const model = comment.digitalModel;
    return {
      heading: `Comentário no modelo ${model?.title ?? ""}`,
      byline: `Publicado por ${comment.author.name} em ${formatDateTime(comment.createdAt)}`,
      quote: comment.body,
      model: model && {
        title: model.title,
        thumbnailUrl: model.thumbnailUrl,
        line: `${formatPrice(model.priceCents)} • ${model.seller?.name ?? "Criador"}`,
      },
      hint: "Você está denunciando um comentário, não o modelo. Para denunciar o modelo, use a bandeira no próprio post.",
    };
  }

  const model = await getModel(id, signal);
  return {
    heading: `Modelo ${model.title}`,
    byline: `Publicado por ${model.seller?.name ?? "Criador"} em ${formatDateTime(model.createdAt)}`,
    quote: null,
    model: {
      title: model.title,
      thumbnailUrl: model.thumbnailUrl,
      line: `${formatPrice(model.priceCents)} • ${model.seller?.name ?? "Criador"}`,
    },
    hint: "Você está denunciando o modelo (imagem, descrição ou arquivo), não um comentário dele.",
  };
};

const ReportContentPage = () => {
  const { tipo, id = "" } = useParams();
  const navigate = useNavigate();
  const kind = KINDS.find((value) => value === tipo) ?? null;

  const { data: context, error } = useResource(
    loadContext,
    { kind: kind ?? "modelo", id },
    "Não foi possível carregar o conteúdo.",
  );

  const [reason, setReason] = useState<ReportReason>("abusive");
  const [details, setDetails] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const text = details.trim();
    if (text.length < 10) {
      setFormError("Descreva o que aconteceu (pelo menos 10 caracteres).");
      return;
    }
    if (!confirmed) {
      setFormError("Confirme que o relato é verdadeiro antes de enviar.");
      return;
    }

    setBusy(true);
    try {
      const report =
        kind === "comentario"
          ? await reportComment(id, reason, text)
          : kind === "conversa"
            ? await reportConversation(id, reason, text)
            : await reportModel(id, reason, text);
      navigate(`/denuncias/${report.id}/enviada`, { replace: true });
    } catch (err) {
      setFormError(getErrorMessage(err, "Não foi possível enviar a denúncia."));
      setBusy(false);
    }
  };

  if (!kind || error) {
    return (
      <Container className="flex flex-col gap-7 pt-9 pb-16">
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error ?? "Tipo de conteúdo inválido."}
        </p>
      </Container>
    );
  }

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Denunciar conteúdo
        </h1>
        <p className="text-[15px] text-ink-muted">
          Ajude a manter a comunidade segura. Nossa equipe analisa cada relato
          com cuidado.
        </p>
      </div>

      {!context ? (
        <p role="status" className="text-sm text-ink-muted">
          Carregando conteúdo...
        </p>
      ) : (
        <div className="grid grid-cols-[1fr_380px] items-start gap-6">
          <form
            onSubmit={handleSubmit}
            className={`${cardClass} flex flex-col gap-5`}
          >
            <div className="flex flex-col gap-2">
              <h2 className="text-xl font-semibold text-ink">
                Conteúdo da denúncia
              </h2>
              <p className="text-sm font-semibold text-ink">
                {context.heading}
              </p>
              <p className="text-[13px] text-ink-muted">{context.byline}</p>
              {context.quote && (
                <blockquote className="text-[15px] whitespace-pre-line text-ink">
                  “{context.quote}”
                </blockquote>
              )}
            </div>

            <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
              Motivo da denúncia *
              <select
                value={reason}
                disabled={busy}
                onChange={(event) =>
                  setReason(event.target.value as ReportReason)
                }
                className={selectClass}
              >
                {REASONS.map((value) => (
                  <option key={value} value={value}>
                    {REPORT_REASON_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>

            <TextArea
              label="Descreva o que aconteceu *"
              rows={5}
              maxLength={2000}
              value={details}
              disabled={busy}
              placeholder="Explique por que este conteúdo viola as diretrizes."
              onChange={(event) => setDetails(event.target.value)}
            />

            <Checkbox
              label="Confirmo que o relato é verdadeiro e estou agindo de boa-fé."
              checked={confirmed}
              disabled={busy}
              onChange={(event) => setConfirmed(event.target.checked)}
            />

            {formError && (
              <p
                role="alert"
                className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
              >
                {formError}
              </p>
            )}

            <div className="flex gap-3">
              <Button type="submit" disabled={busy}>
                {busy ? "Enviando..." : "Confirmar denúncia"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={() => navigate(-1)}
              >
                Cancelar e voltar
              </Button>
            </div>
          </form>

          <aside className="flex flex-col gap-6">
            {!context.model && (
              <section className={`${cardClass} flex flex-col gap-3`}>
                <h2 className="text-xl font-semibold text-ink">
                  Contexto do conteúdo
                </h2>
                <p className="text-[13px] text-ink-muted">{context.hint}</p>
              </section>
            )}
            {context.model && (
              <section className={`${cardClass} flex flex-col gap-3`}>
                <h2 className="text-xl font-semibold text-ink">
                  Contexto do conteúdo
                </h2>
                <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-blue-soft">
                  {context.model.thumbnailUrl ? (
                    <img
                      src={context.model.thumbnailUrl}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : (
                    <Box size={48} className="text-action/40" aria-hidden />
                  )}
                </div>
                <p className="text-[15px] font-semibold text-ink">
                  {context.model.title}
                </p>
                <p className="text-[13px] text-ink-muted">
                  {context.model.line}
                </p>
                <p className="text-[13px] text-ink-muted">{context.hint}</p>
              </section>
            )}

            <Notice
              compact
              icon={<Info size={20} className="text-action" aria-hidden />}
              title="Privacidade do denunciante"
            >
              Seu nome e seus dados não são compartilhados com o autor. O
              resultado chega nas notificações e em Minhas denúncias.
            </Notice>
          </aside>
        </div>
      )}
    </Container>
  );
};

export default ReportContentPage;
