import { Box } from "lucide-react";
import { useNavigate } from "react-router";
import { formatDate, formatOrderNumber, formatPrice } from "../../lib/format";
import { orderStatusInfo } from "../../lib/orderStatus";
import type { Order, OrderStatus } from "../../types/order";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

const dateLabel: Record<OrderStatus, string> = {
  paid: "Pago em",
  pending_payment: "Criado em",
  canceled: "Cancelado em",
};

const detailLabel: Record<OrderStatus, string> = {
  paid: "Arquivos disponíveis para download",
  pending_payment: "Aguardando confirmação do pagamento",
  canceled: "Compra cancelada • sem download disponível",
};

const OrderCard = ({ order }: { order: Order }) => {
  const navigate = useNavigate();
  const status = orderStatusInfo[order.status];

  const sellers = [...new Set(order.items.map((item) => item.seller.name))];
  const title = order.items.map((item) => item.digitalModel.title).join(" + ");
  const thumbnail = order.items[0]?.digitalModel.thumbnailUrl;
  const count = order.items.length;

  // paid/canceled: updatedAt é o momento da mudança de status
  const date =
    order.status === "pending_payment" ? order.createdAt : order.updatedAt;

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6">
      <header className="flex items-start justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Pedido #{formatOrderNumber(order.id)}
          </h2>
          <p className="text-xs text-ink-muted">
            {dateLabel[order.status]} {formatDate(date)} • {sellers.join(", ")}
          </p>
        </div>
        <Badge tone={status.tone}>{status.label}</Badge>
      </header>

      <div className="flex items-center gap-5">
        <div className="flex size-22 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-blue-soft">
          {thumbnail ? (
            <img
              src={thumbnail}
              alt=""
              loading="lazy"
              className="size-full object-cover"
            />
          ) : (
            <Box size={28} className="text-action/40" aria-hidden />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-ink">{title}</p>
          <p className="text-xs text-ink-muted">
            {count} {count === 1 ? "modelo digital" : "modelos digitais"}
          </p>
          <p
            className={`text-[13px] ${order.status === "paid" ? "text-success" : "text-ink-muted"}`}
          >
            {detailLabel[order.status]}
          </p>
        </div>

        <div className="flex flex-col items-end gap-3">
          <p className="text-xl font-bold text-ink">
            {formatPrice(order.totalPriceCents)}
          </p>
          {order.status !== "canceled" && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate(`/conta/pedidos/${order.id}`)}
            >
              Ver detalhes
            </Button>
          )}
        </div>
      </div>
    </article>
  );
};

export default OrderCard;
