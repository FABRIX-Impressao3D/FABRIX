import { Box } from "lucide-react";
import type { ReactNode } from "react";
import { formatPrice } from "../../lib/format";
import type { OrderItem } from "../../types/order";

type OrderItemRowProps = {
  item: OrderItem;
  note?: string;
  action?: ReactNode;
};

const OrderItemRow = ({ item, note, action }: OrderItemRowProps) => {
  return (
    <div className="flex items-center gap-4.5">
      <div className="flex size-25 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blue-soft">
        {item.digitalModel.thumbnailUrl ? (
          <img
            src={item.digitalModel.thumbnailUrl}
            alt=""
            className="size-full object-cover"
          />
        ) : (
          <Box size={36} className="text-action/40" aria-hidden />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.25">
        <p className="text-[15px] leading-[1.45] font-semibold text-ink">
          {item.digitalModel.title}
        </p>
        <p className="text-xs text-ink-muted">Modelo digital 3D</p>
        <p className="text-xs text-ink-muted">
          Arquivo digital • {item.seller.name}
        </p>
        {note && <p className="text-xs text-ink-muted">{note}</p>}
        {action}
      </div>

      <p className="shrink-0 text-lg leading-[1.45] font-semibold text-ink">
        {formatPrice(item.priceCents)}
      </p>
    </div>
  );
};

export default OrderItemRow;
