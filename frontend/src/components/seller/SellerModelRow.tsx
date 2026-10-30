import { Box } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { getErrorMessage } from "../../lib/api";
import { formatPrice } from "../../lib/format";
import { modelStatusInfo } from "../../lib/modelStatus";
import { archiveModel, updateModelStatus } from "../../services/sellerService";
import type { ModelStatus, SellerModel } from "../../types/seller";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import { useConfirm } from "../../contexts/ConfirmContext";

type SecondaryAction = {
  label: string;
  confirm?: string;
  run: (id: string) => Promise<unknown>;
};

const backToDraft = (id: string) => updateModelStatus(id, "draft");

const SECONDARY: Record<ModelStatus, SecondaryAction | null> = {
  draft: {
    label: "Arquivar",
    confirm: "Arquivar este modelo?",
    run: archiveModel,
  },
  published: {
    label: "Arquivar",
    confirm: "Arquivar este modelo? Ele sai do catálogo.",
    run: archiveModel,
  },
  rejected: {
    label: "Arquivar",
    confirm: "Arquivar este modelo?",
    run: archiveModel,
  },
  suspended: {
    label: "Arquivar",
    confirm: "Arquivar este modelo?",
    run: archiveModel,
  },
  pending_review: { label: "Voltar para rascunho", run: backToDraft },
  archived: { label: "Restaurar", run: backToDraft },
};

type SellerModelRowProps = { model: SellerModel; onChanged: () => void };

const SellerModelRow = ({ model, onChanged }: SellerModelRowProps) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = useConfirm();

  const status = modelStatusInfo[model.status];
  const secondary = SECONDARY[model.status];

  const handleSecondary = async () => {
    if (!secondary) return;
    if (
      secondary.confirm &&
      !(await confirm({
        title: secondary.confirm,
        confirmLabel: secondary.label,
        danger: true,
      }))
    ) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      await secondary.run(model.id);
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível atualizar o modelo."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="flex flex-col gap-2 border-b border-line py-4 last:border-0">
      <div className="grid grid-cols-[1fr_120px_90px_130px_220px] items-center gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex size-18 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-blue-soft">
            {model.thumbnailUrl ? (
              <img
                src={model.thumbnailUrl}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            ) : (
              <Box size={24} className="text-action/40" aria-hidden />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold text-ink">
              {/* Só publicados têm página pública: os demais dariam 404. */}
              {model.status === "published" ? (
                <Link
                  to={`/produto/${model.id}`}
                  viewTransition
                  className="block truncate hover:text-action hover:underline"
                >
                  {model.title}
                </Link>
              ) : (
                model.title
              )}
            </p>
            <p className="text-xs text-ink-muted">
              {model.categories[0]?.name ?? "Sem categoria"} • modelo digital
            </p>
          </div>
        </div>

        <p className="text-sm font-semibold text-ink">
          {formatPrice(model.priceCents)}
        </p>

        <p className="text-xs font-semibold text-ink-muted">
          {model.fileFormat ?? "—"}
        </p>

        <div>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>

        <div className="flex items-center justify-end gap-2">
          {model.status !== "archived" && (
            <Link
              to={`/vendedor/modelos/${model.id}/editar`}
              className="inline-flex h-9.5 items-center rounded-lg border border-line bg-card px-3.5 text-[13px] font-semibold text-navy hover:bg-page"
            >
              Editar
            </Link>
          )}
          {secondary && (
            <Button
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={handleSecondary}
            >
              {secondary.label}
            </Button>
          )}
        </div>
      </div>

      {model.status === "rejected" && model.reviewNote && (
        <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning">
          Observação da moderação: {model.reviewNote}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs font-semibold text-warning">
          {error}
        </p>
      )}
    </li>
  );
};

export default SellerModelRow;
