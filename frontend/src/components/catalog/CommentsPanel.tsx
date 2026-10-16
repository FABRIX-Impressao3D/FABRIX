import { useEffect, useState, type SubmitEvent } from "react";
import { Flag } from "lucide-react";
import { useNavigate } from "react-router";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../lib/api";
import { formatDate } from "../../lib/format";
import {
  createComment,
  getComments,
  reportComment,
} from "../../services/socialService";
import type { ModelComment } from "../../types/social";
import Button from "../ui/Button";
import ReportDialog from "./ReportDialog";

type CommentsPanelProps = {
  modelId: string;
  onCountChange: (delta: number) => void;
};

const CommentsPanel = ({ modelId, onCountChange }: CommentsPanelProps) => {
  const { status, user } = useAuth();
  const navigate = useNavigate();

  const [comments, setComments] = useState<ModelComment[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reporting, setReporting] = useState<ModelComment | null>(null);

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
      setError(getErrorMessage(err, "Não foi possível carregar os comentários."));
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

  return (
    <div className="flex flex-col gap-4 border-t border-line pt-4">
      {status === "authenticated" ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <label className="sr-only" htmlFor={`comment-${modelId}`}>
            Escreva um comentário
          </label>
          <textarea
            id={`comment-${modelId}`}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={2000}
            rows={2}
            placeholder="Escreva um comentário..."
            className="rounded-lg border border-line bg-card p-3 text-sm"
          />
          <Button
            type="submit"
            size="sm"
            disabled={submitting || !body.trim()}
            className="self-end"
          >
            {submitting ? "Enviando..." : "Comentar"}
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
        {comments.map((comment) => (
          <li key={comment.id} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-semibold text-ink">
                {comment.author.name}{" "}
                <span className="font-normal text-ink-muted">
                  • {formatDate(comment.createdAt)}
                </span>
              </p>
              {status === "authenticated" && user?.id !== comment.author.id && (
                <button
                  type="button"
                  onClick={() => setReporting(comment)}
                  aria-label="Denunciar comentário"
                  className="text-ink-muted hover:text-warning"
                >
                  <Flag size={14} aria-hidden />
                </button>
              )}
            </div>
            <p className="text-sm whitespace-pre-line text-ink-muted">
              {comment.body}
            </p>
          </li>
        ))}
      </ul>

      {!loading && comments.length === 0 && !error && (
        <p className="text-[13px] text-ink-muted">Ainda não há comentários.</p>
      )}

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

      {reporting && (
        <ReportDialog
          title="Denunciar comentário"
          onClose={() => setReporting(null)}
          onSubmit={(reason, details) =>
            reportComment(reporting.id, reason, details)
          }
        />
      )}
    </div>
  );
};

export default CommentsPanel;
