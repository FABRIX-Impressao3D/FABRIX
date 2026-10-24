import { useState } from "react";
import { Link } from "react-router";
import useResource from "../../hooks/useResource";
import { getErrorMessage } from "../../lib/api";
import { getInitials } from "../../lib/format";
import { listConnections } from "../../services/creatorService";
import type { Connection, ConnectionDirection } from "../../types/creator";
import Button from "../ui/Button";
import FollowButton from "./FollowButton";

const PAGE_SIZE = 20;

type ConnectionListProps = {
  creatorId: string;
  direction: ConnectionDirection;
  search: string;
};

const loadFirstPage = (arg: ConnectionListProps, signal: AbortSignal) =>
  listConnections(
    arg.creatorId,
    arg.direction,
    { search: arg.search, page: 1, limit: PAGE_SIZE },
    signal,
  );

const ConnectionList = ({
  creatorId,
  direction,
  search,
}: ConnectionListProps) => {
  const first = useResource(
    loadFirstPage,
    { creatorId, direction, search },
    "Não foi possível carregar as conexões.",
  );

  const [more, setMore] = useState<Connection[]>([]);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  // Cliques em Seguir nesta lista (id da pessoa -> segue ou não).
  const [followed, setFollowed] = useState<Record<string, boolean>>({});

  if (first.error) {
    return (
      <p role="alert" className="text-sm font-semibold text-warning">
        {first.error}
      </p>
    );
  }
  if (!first.data) {
    return (
      <p role="status" className="text-sm text-ink-muted">
        Carregando pessoas...
      </p>
    );
  }

  const items = [...first.data.items, ...more];
  const total = first.data.pagination.totalItems;
  const label = direction === "followers" ? "seguidores" : "perfis seguidos";

  const handleLoadMore = async () => {
    setLoadingMore(true);
    setMoreError(null);
    try {
      const next = await listConnections(creatorId, direction, {
        search,
        page: page + 1,
        limit: PAGE_SIZE,
      });
      setMore((current) => [...current, ...next.items]);
      setPage(page + 1);
    } catch (err) {
      setMoreError(getErrorMessage(err, "Não foi possível carregar mais."));
    } finally {
      setLoadingMore(false);
    }
  };

  if (items.length === 0) {
    return (
      <p className="text-[15px] text-ink-muted">
        {search
          ? "Ninguém encontrado com essa busca."
          : direction === "followers"
            ? "Ainda não há seguidores."
            : "Este criador ainda não segue ninguém."}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {items.map((person) => (
          <li key={person.id} className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blue-soft text-sm font-semibold text-action">
              {getInitials(person.storeName ?? person.name)}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              {person.isCreator ? (
                <Link
                  to={`/criadores/${person.id}`}
                  className="truncate text-[15px] font-semibold text-ink hover:text-action"
                >
                  {person.storeName ?? person.name}
                </Link>
              ) : (
                <p className="truncate text-[15px] font-semibold text-ink">
                  {person.name}
                </p>
              )}
              <p className="text-[13px] text-ink-muted">
                {person.isCreator
                  ? `Criador • ${person.followersCount.toLocaleString("pt-BR")} ${
                      person.followersCount === 1 ? "seguidor" : "seguidores"
                    }`
                  : "Comprador da comunidade"}
              </p>
            </div>
            {person.isCreator && (
              <div className="w-36 shrink-0">
                <FollowButton
                  creatorId={person.id}
                  following={followed[person.id] ?? person.followedByMe}
                  onChange={(state) =>
                    setFollowed((current) => ({
                      ...current,
                      [person.id]: state.following,
                    }))
                  }
                  fullWidth
                />
              </div>
            )}
          </li>
        ))}
      </ul>

      <p className="text-[13px] text-ink-muted">
        Mostrando {items.length} de {total.toLocaleString("pt-BR")} {label}
      </p>

      {moreError && (
        <p role="alert" className="text-xs font-semibold text-warning">
          {moreError}
        </p>
      )}

      {items.length < total && (
        <div>
          <Button
            variant="secondary"
            disabled={loadingMore}
            onClick={handleLoadMore}
          >
            {loadingMore ? "Carregando..." : "Carregar mais"}
          </Button>
        </div>
      )}
    </div>
  );
};

export default ConnectionList;
