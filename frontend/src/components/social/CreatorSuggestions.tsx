import { Link } from "react-router";
import { getInitials } from "../../lib/format";
import type { CreatorSuggestion, FollowState } from "../../types/creator";
import FollowButton from "./FollowButton";

type CreatorSuggestionsProps = {
  creators: CreatorSuggestion[];
  isFollowing: (id: string) => boolean;
  onFollowChange: (id: string, state: FollowState) => void;
};

const CreatorSuggestions = ({
  creators,
  isFollowing,
  onFollowChange,
}: CreatorSuggestionsProps) => {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6">
      <h2 className="text-xl font-semibold text-ink">
        Criadores para conhecer
      </h2>

      {creators.length === 0 ? (
        <p className="text-[13px] text-ink-muted">
          Você já segue todos os criadores em destaque.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {creators.map((creator) => (
            <li key={creator.id} className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-soft text-sm font-semibold text-action">
                {getInitials(creator.storeName)}
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link
                  to={`/criadores/${creator.id}`}
                  className="truncate text-sm font-semibold text-ink hover:text-action"
                >
                  {creator.storeName}
                </Link>
                <p className="text-xs text-ink-muted">
                  {creator.modelsCount}{" "}
                  {creator.modelsCount === 1 ? "modelo" : "modelos"} •{" "}
                  {creator.followersCount.toLocaleString("pt-BR")}{" "}
                  {creator.followersCount === 1 ? "seguidor" : "seguidores"}
                </p>
              </div>
              <FollowButton
                creatorId={creator.id}
                following={isFollowing(creator.id)}
                onChange={(state) => onFollowChange(creator.id, state)}
                size="sm"
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default CreatorSuggestions;
