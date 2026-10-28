import { getInitials } from "../../lib/format";
import {
  describeNotification,
  formatNotificationTime,
} from "../../lib/notifications";
import type { AppNotification } from "../../types/notification";
import Badge from "../ui/Badge";

type NotificationItemProps = {
  notification: AppNotification;
  now: number;
  onOpen: (notification: AppNotification, to: string) => void;
  onMarkRead: (notification: AppNotification) => void;
};

const NotificationItem = ({
  notification,
  now,
  onOpen,
  onMarkRead,
}: NotificationItemProps) => {
  const view = describeNotification(notification);
  const unread = notification.readAt === null;

  return (
    <li
      className={`flex flex-col gap-3 rounded-xl border p-4 ${
        unread ? "border-action/30 bg-card" : "border-line bg-card"
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-soft text-sm font-semibold text-action">
          {notification.actor ? getInitials(notification.actor.name) : "FX"}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-sm font-semibold text-ink">{view.text}</p>
          <p className="text-xs text-ink-muted">
            {formatNotificationTime(notification.createdAt, now)} • {view.kind}
          </p>
          {view.note && (
            <p className="mt-1 rounded-lg bg-blue-soft px-3 py-2 text-[13px] whitespace-pre-line text-ink">
              <span className="font-semibold">Justificativa da moderação: </span>
              {view.note}
            </p>
          )}
        </div>
        <Badge tone={unread ? "blue" : "neutral"}>
          {unread ? "Não lida" : "Lida"}
        </Badge>
      </div>

      <div className="flex gap-4 pl-13 text-[13px] font-semibold">
        {view.link && (
          <button
            type="button"
            onClick={() => onOpen(notification, view.link!.to)}
            className="text-action"
          >
            {view.link.label} →
          </button>
        )}
        {unread && !view.link && (
          <button
            type="button"
            onClick={() => onMarkRead(notification)}
            className="text-ink-muted hover:text-ink"
          >
            Marcar como lida
          </button>
        )}
      </div>
    </li>
  );
};

export default NotificationItem;
