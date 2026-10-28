import { Info } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import useResource from "../hooks/useResource";
import { getErrorMessage } from "../lib/api";
import { formatDate, getInitials } from "../lib/format";
import { listBlockedUsers, unblockUser } from "../services/messageService";
import type { BlockedUser } from "../types/message";
import CardListSkeleton from "../components/ui/CardListSkeleton";
import { useConfirm } from "../contexts/ConfirmContext";

const PAGE_SIZE = 10;

const loadPage = (page: number, signal: AbortSignal) =>
  listBlockedUsers(page, PAGE_SIZE, signal);

const BlockedUsersPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);

  const { data, loading, error, refresh } = useResource(
    loadPage,
    page,
    "Não foi possível carregar os bloqueios.",
  );

  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const confirm = useConfirm();

  const handleUnblock = async (person: BlockedUser) => {
    const ok = await confirm({
      title: `Desbloquear ${person.name}?`,
      message: "Vocês voltam a poder trocar mensagens, comentar e se seguir.",
      confirmLabel: "Desbloquear",
    });
    if (!ok) return;

    setBusyId(person.id);
    setNotice(null);
    setActionError(null);

    try {
      await unblockUser(person.id);
      setNotice(`${person.name} pode voltar a enviar mensagens e comentar.`);
      refresh();
    } catch (err) {
      setActionError(getErrorMessage(err, "Não foi possível desbloquear."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Usuários bloqueados
        </h1>
        <p className="text-[15px] text-ink-muted">
          Quem você bloqueia não pode enviar mensagens, comentar nos seus posts
          nem seguir você.
        </p>
      </div>

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="A pessoa bloqueada não é avisada"
      >
        Conversas antigas continuam no seu histórico, mas sem novas mensagens.
        Para relatar abuso, use também “Denunciar”.
      </Notice>

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-success-soft px-4 py-3 text-[13px] font-semibold text-success"
        >
          {notice}
        </p>
      )}

      {(error || actionError) && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error ?? actionError}
        </p>
      )}

      <section
        className="rounded-xl border border-line bg-card"
        aria-busy={loading}
      >
        {!data ? (
          <CardListSkeleton label="Carregando bloqueios..." count={2} />
        ) : data.items.length === 0 ? (
          <p className="p-6 text-[15px] text-ink-muted">
            Você não bloqueou ninguém.
          </p>
        ) : (
          <ul className={loading ? "opacity-60 animate-fade-up" : ""}>
            {data.items.map((person) => (
              <li
                key={person.id}
                className="flex items-center gap-3 border-b border-line px-4 py-3.5 last:border-b-0"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-soft text-sm font-semibold text-action">
                  {getInitials(person.name)}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="truncate text-[15px] font-semibold text-ink">
                    {person.name}
                  </p>
                  <p className="text-[13px] text-ink-muted">
                    Bloqueado em {formatDate(person.blockedAt)}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  disabled={busyId === person.id}
                  onClick={() => handleUnblock(person)}
                >
                  {busyId === person.id ? "Desbloqueando..." : "Desbloquear"}
                </Button>
              </li>
            ))}
          </ul>
        )}

        {data && data.items.length > 0 && (
          <div className="flex items-center justify-between border-t border-line px-4 py-3">
            <p className="text-xs text-ink-muted">
              Mostrando {data.items.length} de {data.pagination.totalItems}{" "}
              {data.pagination.totalItems === 1 ? "bloqueio" : "bloqueios"}
            </p>
            {data.pagination.totalPages > 1 && (
              <Pagination
                page={page}
                totalPages={data.pagination.totalPages}
                onChange={(next) => setSearchParams({ pagina: String(next) })}
              />
            )}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-2 rounded-xl border border-line bg-card p-6">
        <h2 className="text-xl font-semibold text-ink">
          Bloqueou alguém por engano?
        </h2>
        <p className="text-[15px] text-ink-muted">
          Ao desbloquear, a pessoa volta a poder enviar mensagens e comentar.
          Ela não é notificada e não volta a seguir você automaticamente.
        </p>
      </section>
    </>
  );
};

export default BlockedUsersPage;
