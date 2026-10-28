import { Box } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { formatDate, formatPrice } from "../../lib/format";
import type { DigitalModel } from "../../types/catalog";
import Button from "../ui/Button";
import ModelSocialBar from "./ModelSocialBar";

const getInitials = (name: string): string =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

const ModelPost = ({
  model,
  actions,
  headerAction,
}: {
  model: DigitalModel;
  actions?: ReactNode;
  headerAction?: ReactNode;
}) => {
  const navigate = useNavigate();
  const creatorName = model.seller?.name ?? "Criador";

  return (
    <article className="flex flex-col gap-5 rounded-xl border border-line bg-card p-4 sm:p-6">
      <div className="flex items-center gap-3.5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-soft text-[15px] font-semibold text-action">
          {getInitials(creatorName)}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.75">
          <Link
            viewTransition
            to={`/criadores/${model.sellerId}`}
            className="truncate text-sm font-semibold text-ink hover:text-action"
          >
            {creatorName}
          </Link>
          <p className="text-xs text-ink-muted">
            Criador verificado • publicado em {formatDate(model.createdAt)}
          </p>
        </div>
        {headerAction}
      </div>
      <div className="group flex flex-col gap-3.5 rounded-xl border border-line bg-card p-3">
        <div className="flex h-55 items-center justify-center overflow-hidden rounded-xl bg-blue-soft">
          {model.thumbnailUrl ? (
            <img
              src={model.thumbnailUrl}
              alt={model.title}
              loading="lazy"
              className="size-full object-cover transition-transform duration-300 ease-out-soft group-hover:scale-[1.04]"
            />
          ) : (
            <Box size={48} className="text-action/40" aria-hidden />
          )}
        </div>

        <div className="flex flex-col gap-1.25">
          <p className="text-[11px] text-ink-muted">
            {model.categories[0]?.name ?? "Sem categoria"}
          </p>
          <h2 className="text-[17px] leading-[1.45] font-semibold text-ink">
            <Link
              viewTransition
              to={`/produto/${model.id}`}
              className="hover:text-action"
            >
              {model.title}
            </Link>
          </h2>
          <p className="text-[22px] leading-[1.45] font-bold text-ink">
            {formatPrice(model.priceCents)}
          </p>
          <p className="text-[11px] text-ink-muted">{creatorName}</p>
        </div>
      </div>

      <p className="line-clamp-2 text-sm text-ink-muted">{model.description}</p>

      {actions ?? (
        <>
          <Button
            fullWidth
            onClick={() =>
              navigate(`/produto/${model.id}`, { viewTransition: true })
            }
          >
            Comprar
          </Button>

          {/* Só no catálogo: as listas com ações próprias (ex.: favoritos)
              não trazem o resumo social. */}
          <ModelSocialBar model={model} />
        </>
      )}
    </article>
  );
};

export default ModelPost;
