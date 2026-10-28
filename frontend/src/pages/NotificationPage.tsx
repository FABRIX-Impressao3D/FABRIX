import { Info } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import NotificationItem from "../components/account/NotificationItem";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import useResource from "../hooks/useResource";
import { getErrorMessage } from "../lib/api";
import { notificationGroup } from "../lib/notifications";
import { refreshUnreadCount } from "../lib/unreadNotifications";
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationService";
import type {
  AppNotification,
  NotificationCategory,
} from "../types/notification";
import CardListSkeleton from "../components/ui/CardListSkeleton";

const PAGE_SIZE = 20;

type Tab = "all" | "unread" | NotificationCategory;

const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "unread", label: "Não lidas" },
  { value: "social", label: "Social" },
  { value: "prints", label: "Impressões" },
  { value: "reports", label: "Denúncias" },
  { value: "store", label: "Loja" },
];

const loadPage = async (
  arg: { tab: Tab; page: number },
  signal: AbortSignal,
) => ({
  result: await listNotifications(
    {
      unreadOnly: arg.tab === "unread",
      category: arg.tab === "all" || arg.tab === "unread" ? undefined : arg.tab,
      page: arg.page,
      limit: PAGE_SIZE,
    },
    signal,
  ),
  // Momento da carga: "Hoje" e "Esta semana" são calculados contra ele.
  now: Date.now(),
});

const loadUnread = (_: null, signal: AbortSignal) => getUnreadCount(signal);

const parseTab = (value: string | null): Tab =>
  TABS.find((tab) => tab.value === value)?.value ?? "all";

const NotificationsPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = parseTab(searchParams.get("aba"));
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);

  const { data, loading, error, refresh } = useResource(
    loadPage,
    { tab, page },
    "Não foi possível carregar as notificações.",
  );
  const unread = useResource(loadUnread, null, "");

  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const reload = () => {
    refresh();
    unread.refresh();
    void refreshUnreadCount();
  };

  const handleOpen = async (notification: AppNotification, to: string) => {
    if (notification.readAt === null) {
      // Falha ao marcar não impede abrir o destino.
      await markNotificationRead(notification.id).catch(() => undefined);
      void refreshUnreadCount();
    }
    navigate(to);
  };

  const handleMarkRead = async (notification: AppNotification) => {
    setActionError(null);
    try {
      await markNotificationRead(notification.id);
      reload();
    } catch (err) {
      setActionError(
        getErrorMessage(err, "Não foi possível marcar como lida."),
      );
    }
  };

  const handleMarkAll = async () => {
    setActionError(null);
    setBusy(true);
    try {
      await markAllNotificationsRead();
      reload();
    } catch (err) {
      setActionError(
        getErrorMessage(err, "Não foi possível marcar todas como lidas."),
      );
    } finally {
      setBusy(false);
    }
  };

  // A lista vem do mais novo para o mais antigo: basta abrir um grupo novo
  // quando o rótulo muda.
  const groups: { label: string; items: AppNotification[] }[] = [];
  for (const notification of data?.result.items ?? []) {
    const label = notificationGroup(notification.createdAt, data!.now);
    const last = groups.at(-1);
    if (last?.label === label) last.items.push(notification);
    else groups.push({ label, items: [notification] });
  }

  return (
    <>
      <div className="flex items-start justify-between gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
            Tudo que acontece por aqui
          </h1>
          <p className="text-[15px] text-ink-muted">
            Suas conexões, conversas e atualizações da Fabrix em um só lugar.
          </p>
        </div>
        <Button
          variant="secondary"
          disabled={busy || !unread.data}
          onClick={handleMarkAll}
        >
          {busy ? "Marcando..." : "Marcar como lidas"}
        </Button>
      </div>

      <div
        role="group"
        aria-label="Filtrar notificações"
        className="flex flex-wrap gap-x-6 border-b border-line"
      >
        {TABS.map(({ value, label }) => {
          const active = value === tab;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => setSearchParams({ aba: value })}
              className={`-mb-px border-b-2 pb-3 text-[15px] ${
                active
                  ? "border-action font-semibold text-action"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              {label}
              {value === "unread" && unread.data ? ` (${unread.data})` : ""}
            </button>
          );
        })}
      </div>

      {(error || actionError) && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error ?? actionError}
        </p>
      )}

      {!data ? (
        <CardListSkeleton label="Carregando notificações..." count={5} />
      ) : groups.length === 0 ? (
        <section className="rounded-xl border border-line bg-card p-6">
          <p className="text-[15px] text-ink-muted">
            {tab === "unread"
              ? "Você está em dia: nenhuma notificação não lida."
              : "Nenhuma notificação por aqui ainda."}
          </p>
        </section>
      ) : (
        <div
          className={`flex flex-col gap-6 ${loading ? "opacity-60" : ""}`}
          aria-busy={loading}
        >
          {groups.map((group) => (
            <section
              key={group.label}
              className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6"
            >
              <h2 className="text-xl font-semibold text-ink">{group.label}</h2>
              <ul className="animate-fade-up flex flex-col gap-3">
                {group.items.map((notification) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    now={data.now}
                    onOpen={handleOpen}
                    onMarkRead={handleMarkRead}
                  />
                ))}
              </ul>
            </section>
          ))}

          {data.result.pagination.totalPages > 1 && (
            <div className="flex justify-end">
              <Pagination
                page={page}
                totalPages={data.result.pagination.totalPages}
                onChange={(next) =>
                  setSearchParams({ aba: tab, pagina: String(next) })
                }
              />
            </div>
          )}
        </div>
      )}

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="Sua identidade é protegida"
      >
        Quando você denuncia algo, o autor do conteúdo não recebe o seu nome nem
        os seus dados.
      </Notice>
    </>
  );
};

export default NotificationsPage;
