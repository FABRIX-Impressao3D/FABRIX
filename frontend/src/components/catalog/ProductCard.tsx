import { ArrowUpRight, Box } from "lucide-react";
import { Link } from "react-router";
import { formatPrice } from "../../lib/format";
import type { DigitalModel } from "../../types/catalog";

const ProductCard = ({ model }: { model: DigitalModel }) => {
  return (
    <article className="group">
      <Link
        viewTransition
        to={`/produto/${model.id}`}
        aria-label={model.title}
        // Altura fixa do Figma no desktop; em telas menores, a proporção
        // acompanha a largura do card.
        className="flex aspect-305/220 items-center justify-center overflow-hidden rounded-xl bg-blue-soft lg:aspect-auto lg:h-55"
      >
        {model.thumbnailUrl ? (
          <img
            src={model.thumbnailUrl}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 ease-out-soft group-hover:scale-[1.04]"
          />
        ) : (
          <Box size={48} className="text-action/40" aria-hidden />
        )}
      </Link>

      <div className="flex flex-col gap-1.25">
        <p className="text-[11px] text-ink-muted">
          {model.categories[0]?.name ?? ""}
        </p>

        <h3 className="text-[15px] leading-[1.45] font-semibold text-ink sm:text-[17px]">
          <Link
            viewTransition
            to={`/produto/${model.id}`}
            className="hover:text-action"
          >
            {model.title}
          </Link>
        </h3>

        <p className="text-xs text-ink-muted">Arquivo digital 3D</p>

        <p className="text-lg leading-[1.45] font-bold text-ink sm:text-[22px]">
          {formatPrice(model.priceCents)}
        </p>

        <p className="text-xs text-ink-muted">acesso após aprovação</p>

        <div className="flex items-center justify-between">
          <p className="truncate text-[11px] text-ink-muted">
            {model.seller?.name ?? ""}
          </p>
          <ArrowUpRight
            size={18}
            className="shrink-0 text-ink-muted transition-[translate,color] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-action"
            aria-hidden
          />
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
