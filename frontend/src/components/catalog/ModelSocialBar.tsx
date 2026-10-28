import { useState } from "react";
import { useNavigate } from "react-router";
import { Bookmark, Flag, Heart, MessageCircle } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../lib/api";
import { setFavorite, setLike } from "../../services/socialService";
import type { DigitalModel } from "../../types/catalog";
import CommentsPanel from "./CommentsPanel";

type SocialState = {
  likesCount: number;
  liked: boolean;
  favorited: boolean;
  commentsCount: number;
};

type ModelSocialBarProps = {
  model: DigitalModel;
  // Página do post: a lista fica fora da barra; o botão só rola até ela.
  commentsCount?: number;
  onCommentsClick?: () => void;
};

const actionClass = (active: boolean) =>
  [
    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold",
    "focus-visible:outline-2 focus-visible:outline-action disabled:opacity-60",
    active ? "text-action" : "text-ink-muted hover:text-ink",
  ].join(" ");

const ModelSocialBar = ({
  model,
  commentsCount,
  onCommentsClick,
}: ModelSocialBarProps) => {
  const { status, user } = useAuth();
  const navigate = useNavigate();

  const [state, setState] = useState<SocialState>({
    likesCount: model.likesCount ?? 0,
    liked: model.likedByMe ?? false,
    favorited: model.favoritedByMe ?? false,
    commentsCount: model.commentsCount ?? 0,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showComments, setShowComments] = useState(false);

  // Qual ícone acabou de ser ativado (toca o "pop" uma vez).
  const [popped, setPopped] = useState<"like" | "favorite" | null>(null);

  const isOwner = user?.id === model.sellerId;

  // Atualização otimista: aplica já e desfaz se a API recusar.
  const toggle = async (kind: "like" | "favorite") => {
    const activating = kind === "like" ? !state.liked : !state.favorited;
    if (activating) setPopped(kind);

    if (status !== "authenticated") {
      navigate("/login");
      return;
    }

    const previous = state;
    const next =
      kind === "like"
        ? {
            ...state,
            liked: !state.liked,
            likesCount: state.likesCount + (state.liked ? -1 : 1),
          }
        : { ...state, favorited: !state.favorited };

    setState(next);
    setError(null);
    setBusy(true);

    try {
      const result =
        kind === "like"
          ? await setLike(model.id, next.liked)
          : await setFavorite(model.id, next.favorited);
      setState((current) => ({
        ...current,
        likesCount: result.likesCount,
        liked: result.liked,
        favorited: result.favorited,
      }));
    } catch (err) {
      setState(previous);
      setError(getErrorMessage(err, "Não foi possível concluir a ação."));
    } finally {
      setBusy(false);
    }
  };

  const handleReport = () => {
    if (status !== "authenticated") {
      navigate("/login");
      return;
    }
    navigate(`/denunciar/modelo/${model.id}`);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-1 border-t border-line pt-3">
        <button
          type="button"
          onClick={() => toggle("like")}
          disabled={busy}
          aria-pressed={state.liked}
          aria-label={state.liked ? "Remover curtida" : "Curtir"}
          className={actionClass(state.liked)}
        >
          <Heart
            size={18}
            aria-hidden
            fill={state.liked ? "currentColor" : "none"}
            className={popped === "like" ? "animate-pop" : undefined}
            onAnimationEnd={() => setPopped(null)}
          />
          {state.likesCount}
        </button>
        <button
          type="button"
          onClick={() =>
            onCommentsClick
              ? onCommentsClick()
              : setShowComments((open) => !open)
          }
          aria-expanded={onCommentsClick ? undefined : showComments}
          aria-label="Comentários"
          className={actionClass(showComments)}
        >
          <MessageCircle size={18} aria-hidden />
          {commentsCount ?? state.commentsCount}
        </button>
        <button
          type="button"
          onClick={() => toggle("favorite")}
          disabled={busy}
          aria-pressed={state.favorited}
          aria-label={state.favorited ? "Remover dos favoritos" : "Favoritar"}
          className={actionClass(state.favorited)}
        >
          <Bookmark
            size={18}
            aria-hidden
            fill={state.favorited ? "currentColor" : "none"}
            className={popped === "favorite" ? "animate-pop" : undefined}
            onAnimationEnd={() => setPopped(null)}
          />
        </button>
        {!isOwner && (
          <button
            type="button"
            onClick={handleReport}
            aria-label="Denunciar produto"
            className={`${actionClass(false)} ml-auto`}
          >
            <Flag size={16} aria-hidden />
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-[13px] font-semibold text-warning">
          {error}
        </p>
      )}

      {showComments && !onCommentsClick && (
        <div className="animate-fade-up border-t border-line pt-4">
          <CommentsPanel
            modelId={model.id}
            sellerId={model.sellerId}
            showPostLink
            onCountChange={(delta) =>
              setState((current) => ({
                ...current,
                commentsCount: current.commentsCount + delta,
              }))
            }
          />
        </div>
      )}
    </div>
  );
};

export default ModelSocialBar;
