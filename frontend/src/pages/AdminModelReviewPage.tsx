import { Box, Info } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import ModelDecisionPanel from "../components/admin/ModelDecisionPanel";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import useResource from "../hooks/useResource";
import { getErrorMessage } from "../lib/api";
import {
  formatDate,
  formatDateTime,
  formatFileSize,
  formatPrice,
  getInitials,
} from "../lib/format";
import { MODERATION_STATUS_INFO } from "../lib/modelStatus";
import { getModelFileUrl, getModerationModel } from "../services/adminService";
import type { AdminModelDetail, ModerationStatus } from "../types/admin";

const cardClass = "rounded-xl border border-line bg-card p-6";

const loadModel = (id: string, signal: AbortSignal) =>
  getModerationModel(id, signal);

const formatMonthYear = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", {
    month: "2-digit",
    year: "numeric",
  });

// Linha "Verificação do arquivo" a partir da análise do upload.
const fileCheck = (file: NonNullable<AdminModelDetail["file"]>) => {
  const mesh =
    file.watertight === true
      ? "Malha fechada"
      : file.watertight === false
        ? "Malha aberta: pode falhar na impressão"
        : "Malha não verificada";
  const warnings = file.warnings.length;

  return warnings > 0
    ? `${mesh} • ${warnings} ${warnings === 1 ? "aviso" : "avisos"}`
    : mesh;
};

const Rows = ({ rows }: { rows: [string, string][] }) => (
  <dl className="flex flex-col gap-3 text-[13px]">
    {rows.map(([label, value]) => (
      <div key={label} className="flex justify-between gap-4">
        <dt className="text-ink-muted">{label}</dt>
        <dd className="text-right text-ink">{value}</dd>
      </div>
    ))}
  </dl>
);

const AdminModelReviewPage = () => {
  const { id = "" } = useParams();
  const {
    data: model,
    loading,
    error,
    refresh,
  } = useResource(loadModel, id, "Não foi possível carregar o modelo.");

  const [notice, setNotice] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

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

  const status = MODERATION_STATUS_INFO[model.status as ModerationStatus];
  const creatorName =
    model.seller?.storeName ?? model.seller?.name ?? "Criador removido";
  const submissionLabel =
    model.submission === "resubmission"
      ? "Reenvio"
      : model.submission === "first"
        ? "Primeiro envio"
        : null;

  const handleDownload = async () => {
    setFileError(null);
    try {
      window.location.assign(await getModelFileUrl(model.id));
    } catch (err) {
      setFileError(
        getErrorMessage(err, "Não foi possível gerar o link do arquivo."),
      );
    }
  };

  const fileRows: [string, string][] = model.file
    ? [
        [
          "Arquivo",
          `${model.file.name} • ${formatFileSize(model.file.sizeBytes)}`,
        ],
        ["Verificação do arquivo", fileCheck(model.file)],
        [
          "Dimensões",
          model.file.dimensionsMm
            ? `${model.file.dimensionsMm.x} × ${model.file.dimensionsMm.y} × ${model.file.dimensionsMm.z} mm`
            : "—",
        ],
        [
          "Triângulos",
          model.file.triangleCount?.toLocaleString("pt-BR") ?? "—",
        ],
      ]
    : [["Arquivo", model.fileFormat ?? "—"]];

  const listingRows: [string, string][] = [
    ["Categoria", model.categories.map((item) => item.name).join(", ") || "—"],
    ["Preço", formatPrice(model.priceCents)],
    ["Formato", model.fileFormat ?? "—"],
  ];

  return (
    <>
      <div className="flex flex-col gap-3">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          {model.status === "pending_review"
            ? `Analisar ${model.title}`
            : model.title}
        </h1>
        <p className="text-[15px] text-ink-muted">
          {[
            creatorName,
            `enviado em ${formatDateTime(model.createdAt)}`,
            submissionLabel?.toLowerCase(),
          ]
            .filter(Boolean)
            .join(" • ")}
        </p>
        <div className="flex flex-wrap gap-2">
          {status && <Badge tone={status.tone}>{status.label}</Badge>}
          {submissionLabel && <Badge tone="neutral">{submissionLabel}</Badge>}
          {model.categories.map((item) => (
            <Badge key={item.id}>{item.name}</Badge>
          ))}
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-success-soft px-4 py-3 text-[13px] font-semibold text-success"
        >
          {notice}{" "}
          <Link to="/admin/modelos?status=pending_review" className="underline">
            Voltar para a fila
          </Link>
        </p>
      )}

      <div className="grid grid-cols-[1fr_380px] items-start gap-6">
        <div className="flex flex-col gap-6">
          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">Prévia e arquivo</h2>
            <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-blue-soft">
              {model.thumbnailUrl ? (
                <img
                  src={model.thumbnailUrl}
                  alt={model.title}
                  className="size-full object-cover"
                />
              ) : (
                <Box size={56} className="text-action/40" aria-hidden />
              )}
            </div>
            <Rows rows={fileRows} />
            {fileError && (
              <p role="alert" className="text-xs font-semibold text-warning">
                {fileError}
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
            <Rows rows={listingRows} />
            <p className="text-[13px] whitespace-pre-line text-ink-muted">
              {model.description}
            </p>
            {model.status === "published" && (
              <Link
                to={`/produto/${model.id}`}
                target="_blank"
                className="text-[13px] font-semibold text-action"
              >
                Ver no catálogo →
              </Link>
            )}
          </section>

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">Histórico</h2>
            <ol className="flex flex-col gap-2 text-[13px] text-ink-muted">
              <li>
                {formatDateTime(model.createdAt)} — Modelo enviado por{" "}
                {creatorName}.
              </li>
              {model.history.map((entry) => (
                <li key={entry.id} className="flex flex-col gap-0.5">
                  <span>
                    {formatDateTime(entry.createdAt)} — {entry.summary} por{" "}
                    {entry.actor?.name ?? "administrador removido"}.
                  </span>
                  {typeof entry.metadata.note === "string" &&
                    entry.metadata.note && (
                      <span className="pl-4 text-ink">
                        “{entry.metadata.note}”
                      </span>
                    )}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <ModelDecisionPanel
            model={model}
            onChanged={(message) => {
              setNotice(message);
              refresh();
            }}
          />

          {model.seller && (
            <section className={`${cardClass} flex flex-col gap-4`}>
              <h2 className="text-xl font-semibold text-ink">
                Sobre o criador
              </h2>
              <div className="flex items-center gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blue-soft text-sm font-semibold text-action">
                  {getInitials(creatorName)}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    {creatorName}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {model.seller.name}
                    {model.seller.joinedAt &&
                      ` • vendedor desde ${formatMonthYear(model.seller.joinedAt)}`}
                  </p>
                </div>
              </div>
              {!model.seller.sellerAuthorized && (
                <Badge tone="warning">Venda revogada</Badge>
              )}
              <Rows
                rows={[
                  [
                    "Modelos publicados",
                    String(model.sellerStats.publishedModels),
                  ],
                  [
                    "Denúncias procedentes",
                    String(model.sellerStats.upheldReports),
                  ],
                  ["Conta criada em", formatDate(model.seller.createdAt)],
                ]}
              />
              <Link
                to={`/admin/usuarios/${model.seller.id}`}
                className="text-[13px] font-semibold text-action"
              >
                Ver conta e acesso de vendedor →
              </Link>
            </section>
          )}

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

export default AdminModelReviewPage;
