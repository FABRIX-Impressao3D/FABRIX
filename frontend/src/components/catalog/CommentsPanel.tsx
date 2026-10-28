import { useEffect, useState, type SubmitEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../lib/api";
import { formatDateTime, getInitials } from "../../lib/format";
import {
  createComment,
  deleteComment,
  getComments,
  hideComment,
} from "../../services/socialService";
import type { ModelComment } from "../../types/social";
import Button from "../ui/Button";
import TextArea from "../ui/TextArea";
import { useConfirm } from "../../contexts/ConfirmContext";

type CommentsPanelProps = {
  modelId: string;
  sellerId: string;
  onCountChange: (delta: number) => void;
  // No feed: link para a página do post (lá os comentários já vêm abertos).
  showPostLink?: boolean;
};

const actionClass = "text-xs font-semibold text-ink-muted hover:text-action";

const CommentsPanel = ({
  modelId,
  sellerId,
  onCountChange,
  showPostLink = false,
}: CommentsPanelProps) => {
  const { status, user } = useAuth();
  const navigate = useNavigate();

  const [comments, setComments] = useState<ModelComment[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const confirm = useConfirm();

  const loggedIn = status === "authenticated";
  // Dono do modelo e admin podem ocultar comentários de outras pessoas.
  const canModerate = user?.id === sellerId || Boolean(user?.isAdmin);

  useEffect(() => {
    let cancelled = false;

    getComments(modelId, 1)
      .then((result) => {
        if (cancelled) return;
        setComments(result.items);
        setTotalPages(result.pagination.totalPages);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          getErrorMessage(err, "Não foi possível carregar os comentários."),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [modelId]);

  const loadMore = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getComments(modelId, page + 1);
      setComments((current) => [...current, ...result.items]);
      setPage(page + 1);
      setTotalPages(result.pagination.totalPages);
    } catch (err) {
      setError(
        getErrorMessage(err, "Não foi possível carregar os comentários."),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = body.trim();
    if (!text) return;

    setError(null);
    setSubmitting(true);
    try {
      const created = await createComment(modelId, text);
      setComments((current) => [created, ...current]);
      setBody("");
      onCountChange(1);
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível comentar."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (
    comment: ModelComment,
    mode: "delete" | "hide",
  ) => {
    const ok = await confirm(
      mode === "delete"
        ? {
            title: "Excluir o seu comentário?",
            message: "Ele some do post para todo mundo.",
            confirmLabel: "Excluir comentário",
            danger: true,
          }
        : {
            title: `Ocultar o comentário de ${comment.author.name}?`,
            message: "O comentário some do post e a pessoa é avisada.",
            confirmLabel: "Ocultar comentário",
            danger: true,
          },
    );
    if (!ok) return;

    setError(null);
    try {
      if (mode === "delete") await deleteComment(comment.id);
      else await hideComment(comment.id);
      setComments((current) =>
        current.filter((item) => item.id !== comment.id),
      );
      onCountChange(-1);
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível remover o comentário."));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {loggedIn ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <TextArea
            label="Adicionar comentário"
            rows={3}
            maxLength={2000}
            value={body}
            disabled={submitting}
            placeholder="O que você gostaria de saber sobre este modelo?"
            onChange={(event) => setBody(event.target.value)}
          />
          <Button
            type="submit"
            size="sm"
            disabled={submitting || !body.trim()}
            className="self-start"
          >
            {submitting ? "Publicando..." : "Publicar comentário"}
          </Button>
        </form>
      ) : (
        <p className="text-[13px] text-ink-muted">
          <button
            type="button"
            className="font-semibold text-action"
            onClick={() => navigate("/login")}
          >
            Entre
          </button>{" "}
          para comentar.
        </p>
      )}

      {error && (
        <p role="alert" className="text-[13px] font-semibold text-warning">
          {error}
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {comments.map((comment) => {
          const isMine = user?.id === comment.author.id;
          const isCreator = comment.author.id === sellerId;
          return (
            <li
              key={comment.id}
              className="flex gap-3 rounded-xl border border-line bg-card p-4"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-soft text-xs font-semibold text-action">
                {getInitials(comment.author.name)}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-[13px] font-semibold text-ink">
                  {comment.author.name}
                  {isCreator && (
                    <span className="font-normal text-action">
                      {" "}
                      • criador do modelo
                    </span>
                  )}
                </p>
                <p className="text-xs text-ink-muted">
                  {formatDateTime(comment.createdAt)}
                </p>
                <p className="text-sm whitespace-pre-line text-ink">
                  {comment.body}
                </p>
                {loggedIn && (
                  <div className="flex gap-4 pt-1">
                    {!isMine && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/denunciar/comentario/${comment.id}`)
                        }
                        className={actionClass}
                      >
                        Denunciar comentário
                      </button>
                    )}
                    {isMine && (
                      <button
                        type="button"
                        onClick={() => handleRemove(comment, "delete")}
                        className={actionClass}
                      >
                        Excluir
                      </button>
                    )}
                    {!isMine && canModerate && (
                      <button
                        type="button"
                        onClick={() => handleRemove(comment, "hide")}
                        className={actionClass}
                      >
                        Ocultar
                      </button>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {!loading && comments.length === 0 && !error && (
        <p className="text-[13px] text-ink-muted">
          Ainda não há comentários. Que tal começar a conversa?
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        {page < totalPages && (
          <Button
            variant="secondary"
            size="sm"
            disabled={loading}
            onClick={loadMore}
          >
            {loading ? "Carregando..." : "Ver mais comentários"}
          </Button>
        )}
        {showPostLink && (
          <Link
            to={`/comunidade/modelos/${modelId}`}
            className="text-[13px] font-semibold text-action"
          >
            Ver post completo →
          </Link>
        )}
      </div>
    </div>
  );
};

export default CommentsPanel;
