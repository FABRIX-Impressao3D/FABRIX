import { Link } from "react-router";
import type { DigitalModel } from "../../types/catalog";
import { ArrowUpRight, Box } from "lucide-react";
import { formatPrice } from "../../lib/format";

const ProductCart = ({ model }: { model: DigitalModel }) => {
  return (
    <article>
      <Link
        to={`/produto/${model.id}`}
        aria-label={model.title}
        className="flex h-55 items-center justify-center overflow-hidden rounded-xl bg-blue-soft"
      >
        {model.thumbnailUrl ? (
          <img
            src={model.thumbnailUrl}
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <Box size={48} className="text-action/40" aria-hidden />
        )}
      </Link>

      <div className="flex flex-col gap-1.25">
        <p className="text-[11px] text-ink-muted">
          {model.categories[0]?.name ?? ""}
        </p>

        <h3 className="text-[17px] leading-[1.45] font-semibold text-ink">
          <Link to={`/produto/${model.id}`} className="hover:text-action">
            {model.title}
          </Link>
        </h3>

        <p className="text-xs text-ink-muted">Arquivo digital 3D</p>

        <p className="text-[22px] leading-[1.45] font-bold text-ink">
          {formatPrice(model.priceCents)}
        </p>

        <p className="text-xs text-ink-muted">acesso após aprovação</p>

        <div className="flex items-center justify-between">
          <p className="truncate text-[11px] text-ink-muted">
            {model.seller?.name ?? ""}
          </p>
          <ArrowUpRight
            size={18}
            className="shrink-0 text-ink-muted"
            aria-hidden
          />
        </div>
      </div>
    </article>
  );
};

export default ProductCart;
