import { Box, Info } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import MeshAnalysisCard from "../components/print/MeshAnalysisCard";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Checkbox from "../components/ui/Checkbox";
import Notice from "../components/ui/Notice";
import TextArea from "../components/ui/TextArea";
import useResource from "../hooks/useResource";
import { getErrorMessage } from "../lib/api";
import {
  formatDate,
  formatDateTime,
  formatFileSize,
  formatPrice,
  getInitials,
} from "../lib/format";
import { modelStatusInfo } from "../lib/modelStatus";
import {
  approveModel,
  getModelFileUrl,
  getModerationModel,
  rejectModel,
  restoreModel,
  suspendModel,
} from "../services/adminService";

const cardClass = "rounded-xl border border-line bg-card p-6";

type Decision = "approve" | "reject" | "suspend" | "restore";

const MESSAGES: Record<Decision, string> = {
  approve: "Modelo aprovado e publicado. O criador foi avisado.",
  reject: "Modelo recusado. O criador verá a observação e poderá corrigir.",
  suspend: "Modelo suspenso: saiu do catálogo. O criador foi avisado.",
  restore: "Modelo restaurado: voltou ao catálogo.",
};

const loadModel = (id: string, signal: AbortSignal) =>
  getModerationModel(id, signal);

const AdminModelDetailPage = () => {
  const { id = "" } = useParams();
  const { data: model, loading, error, refresh } = useResource(
    loadModel,
    id,
    "Não foi possível carregar o modelo.",
  );

  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (loading && !model) {
    return (
      <p role="status" className="text-sm text-ink-muted">
        Carregando modelo...
      </p>
    );
  }

  if (error || !model) {
    return (
      <p
        role="alert"
        className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
      >
        {error ?? "Modelo não encontrado."}
      </p>
    );
  }

  const status = modelStatusInfo[model.status];
  const sentAt = new Date(model.createdAt);
  const time = sentAt.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const handleDownload = async () => {
    setActionError(null);
    try {
      window.location.assign(await getModelFileUrl(model.id));
    } catch (err) {
      setActionError(
        getErrorMessage(err, "Não foi possível gerar o link do arquivo."),
      );
    }
  };

  const run = async (decision: Decision) => {
    setActionError(null);
    setNotice(null);

    if ((decision === "reject" || decision === "suspend") && !note.trim()) {
      setActionError("Escreva a observação: ela é enviada ao criador.");
      return;
    }
    if (!confirmed) {
      setActionError("Confirme que conferiu arquivo, descrição e observação.");
      return;
    }

    setBusy(true);

    try {
      if (decision === "approve") await approveModel(model.id);
      if (decision === "reject") await rejectModel(model.id, note.trim());
      if (decision === "suspend") await suspendModel(model.id, note.trim());
      if (decision === "restore") await restoreModel(model.id);
      setNotice(MESSAGES[decision]);
      setNote("");
      setConfirmed(false);
      refresh();
    } catch (err) {
      setActionError(
        getErrorMessage(err, "Não foi possível registrar a decisão."),
      );
    } finally {
      setBusy(false);
    }
  };

  const noteField = (label: string) => (
    <TextArea
      label={label}
      rows={4}
      maxLength={500}
      value={note}
      disabled={busy}
      placeholder="O que motivou a decisão. O criador recebe este texto."
      onChange={(event) => setNote(event.target.value)}
    />
  );

  const rows = [
    ["Categoria", model.categories?.map((item) => item.name).join(", ") || "—"],
    ["Preço", formatPrice(model.priceCents)],
    ["Formato", model.fileFormat ?? "—"],
    ["Contato do criador", model.seller?.email ?? "—"],
  ];

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Analisar {model.title}
        </h1>
        <p className="text-[15px] text-ink-muted">
          {model.seller?.name ?? "—"} • enviado em {formatDate(model.createdAt)}{" "}
          às {time}
        </p>
        <div className="flex flex-wrap gap-2">
          <Badge tone={status.tone}>{status.label}</Badge>
          {model.categories?.map((category) => (
            <Badge key={category.id} tone="blue">
              {category.name}
            </Badge>
          ))}
          {model.seller && !model.seller.sellerAuthorized && (
            <Badge tone="warning">Venda revogada</Badge>
          )}
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-success-soft px-4 py-3 text-[13px] font-semibold text-success"
        >
          {notice}
        </p>
      )}

      <div className="grid grid-cols-[1fr_340px] items-start gap-6">
        <div className="flex flex-col gap-6">
          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">
              Prévia e arquivo
            </h2>
            <div className="flex h-56 items-center justify-center overflow-hidden rounded-lg bg-blue-soft">
              {model.thumbnailUrl ? (
                <img
                  src={model.thumbnailUrl}
                  alt={`Prévia de ${model.title}`}
                  className="size-full object-cover"
                />
              ) : (
                <Box size={40} className="text-action/40" aria-hidden />
              )}
            </div>
            <dl className="flex flex-col gap-2 text-[13px]">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Arquivo</dt>
                <dd className="text-right text-ink">
                  {model.file
                    ? `${model.file.originalName} • ${formatFileSize(model.file.sizeBytes)}`
                    : "—"}
                </dd>
              </div>
            </dl>
            {model.file?.analysis ? (
              <MeshAnalysisCard analysis={model.file.analysis} />
            ) : (
              <p className="text-[13px] text-ink-muted">
                Sem análise automática do arquivo (ZIP ou envio anterior à
                verificação). Baixe e confira antes de aprovar.
              </p>
            )}
            <div>
              <Button variant="secondary" onClick={handleDownload}>
                Baixar arquivo para inspeção
              </Button>
            </div>
          </section>

          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">Dados do anúncio</h2>
            <dl className="flex flex-col gap-2 text-[13px]">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-ink-muted">{label}</dt>
                  <dd className="text-right text-ink">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-[13px] whitespace-pre-line text-ink-muted">
              {model.description}
            </p>
          </section>

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">Histórico</h2>
            <ul className="flex flex-col gap-2 text-[13px] text-ink-muted">
              <li>
                {formatDateTime(model.createdAt)} — Modelo enviado para análise
                {model.seller && ` por ${model.seller.name}`}
              </li>
              {model.history.map((event) => (
                <li key={event.id}>
                  {formatDateTime(event.at)} — {event.summary}
                  {event.actor && ` por ${event.actor}`}
                  {event.note && ` (“${event.note}”)`}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">Decisão</h2>
            {model.status === "pending_review" ? (
              <>
                {noteField("Observação para o criador")}
                <Button
                  fullWidth
                  disabled={busy}
                  onClick={() => run("approve")}
                >
                  Aprovar e publicar
                </Button>
                <Button
                  fullWidth
                  variant="secondary"
                  disabled={busy}
                  onClick={() => run("reject")}
                >
                  Rejeitar e pedir ajustes
                </Button>
                <p className="text-xs text-ink-muted">
                  Rejeitar exige observação: ela é enviada ao criador junto com
                  o pedido de ajustes.
                </p>
              </>
            ) : (
              <p className="text-[13px] text-ink-muted">
                {model.status === "rejected"
                  ? "Aguardando o criador corrigir e reenviar para análise."
                  : "Este modelo já foi analisado."}
                {model.reviewNote && ` Última observação: ${model.reviewNote}`}
                {model.reviewedByName &&
                  ` (${model.reviewedByName}${model.reviewedAt ? `, ${formatDateTime(model.reviewedAt)}` : ""})`}
              </p>
            )}
          </section>

          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">
              {model.status === "suspended"
                ? "Modelo suspenso"
                : "Modelo já publicado"}
            </h2>
            {model.status === "published" && (
              <>
                <p className="text-[13px] text-ink-muted">
                  Suspender tira o modelo do catálogo sem apagar compras já
                  feitas. Restaurar o devolve ao catálogo.
                </p>
                {noteField("Motivo da suspensão *")}
                <Button
                  fullWidth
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
                <Button
                  fullWidth
                  disabled={busy}
                  onClick={() => run("restore")}
                >
                  Restaurar modelo
                </Button>
              </>
            )}
            {model.status !== "published" && model.status !== "suspended" && (
              <p className="text-xs text-ink-muted">
                Disponível apenas para modelos publicados.
              </p>
            )}
          </section>

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">Sobre o criador</h2>
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-soft text-sm font-semibold text-action">
                {getInitials(model.creator.storeName ?? model.seller?.name ?? "?")}
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-ink">
                  {model.creator.storeName ?? model.seller?.name}
                </p>
                <p className="text-xs text-ink-muted">
                  {model.seller?.name}
                  {model.creator.sellerSince &&
                    ` • vendedor desde ${formatDate(model.creator.sellerSince)}`}
                </p>
              </div>
            </div>
            <dl className="flex flex-col gap-2 text-[13px]">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Modelos publicados</dt>
                <dd className="text-ink">{model.creator.publishedCount}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Denúncias procedentes</dt>
                <dd className="text-ink">{model.creator.upheldReports}</dd>
              </div>
            </dl>
            {model.seller && (
              <Link
                to={`/admin/usuarios/${model.seller.id}`}
                className="text-[13px] font-semibold text-action"
              >
                Ver conta do criador →
              </Link>
            )}
          </section>

          {actionError && (
            <p
              role="alert"
              className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
            >
              {actionError}
            </p>
          )}

          <Checkbox
            label="Conferi arquivo, descrição, licença e a observação ao criador."
            checked={confirmed}
            disabled={busy}
            onChange={(event) => setConfirmed(event.target.checked)}
          />

          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="O criador é notificado"
          >
            A decisão e a observação chegam em Notificações e no painel do
            vendedor.
          </Notice>
        </aside>
      </div>
    </>
  );
};

export default AdminModelDetailPage;
