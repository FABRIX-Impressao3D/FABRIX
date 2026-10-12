import { Link, useNavigate } from "react-router";
import type { Creator, DigitalModel } from "../../types/catalog";
import { useEffect, useState } from "react";
import { getCreator } from "../../services/catalogService";
import { formatDate, formatPrice } from "../../lib/format";
import { Box } from "lucide-react";
import Button from "../ui/Button";

const getInitials = (name: string): string =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

const ModelPost = ({ model }: { model: DigitalModel }) => {
  const navigate = useNavigate();
  const [creator, setCreator] = useState<Creator | null>(null);

  useEffect(() => {
    let active = true;

    getCreator(model.sellerId)
      .then((data) => {
        if (active) setCreator(data);
      })
      .catch(() => {
        // sem nome: mantem genérico
      });

    return () => {
      active = false;
    };
  }, [model.sellerId]);

  const creatorName = creator?.name ?? "Criador";

  return (
    <article className="flex flex-col gap-5 rounded-xl border border-line bg-card p-6">
      <div className="flex items-center gap-3.5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-soft text-[15px] font-semibold text-action">
          {getInitials(creatorName)}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.75">
          <p className="truncate text-sm font-semibold text-ink">
            {creatorName}
          </p>
          <p className="text-xs text-ink-muted">
            Criador verificado • publicado em {formatDate(model.createdAt)}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-3.5 rounded-xl border border-line bg-card p-3">
        <div className="flex h-55 items-center justify-center overflow-hidden rounded-xl bg-blue-soft">
          {model.thumbnailUrl ? (
            <img
              src={model.thumbnailUrl}
              alt={model.title}
              loading="lazy"
              className="size-full object-cover"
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
            <Link to={`/produto/${model.id}`} className="hover:text-action">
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

      <Button fullWidth onClick={() => navigate(`/produto/${model.id}`)}>
        Comprar
      </Button>
    </article>
  );
};

export default ModelPost;
