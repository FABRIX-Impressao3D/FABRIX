import { Search } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import OrderCard from "../components/orders/OrderCard";
import Button from "../components/ui/Button";
import TextField from "../components/ui/TextField";
import useMyOrders from "../hooks/useMyOrders";
import { formatOrderNumber } from "../lib/format";
import { orderStatusInfo } from "../lib/orderStatus";
import type { OrderStatus } from "../types/order";
import CardListSkeleton from "../components/ui/CardListSkeleton";

const DAY_MS = 24 * 60 * 60 * 1000;

const PERIODS = [
  { value: "all", label: "Todo o período", days: 0 },
  { value: "30", label: "Últimos 30 dias", days: 30 },
  { value: "90", label: "Últimos 3 meses", days: 90 },
  { value: "365", label: "Últimos 12 meses", days: 365 },
];

const STATUSES = Object.keys(orderStatusInfo) as OrderStatus[];

const selectClass =
  "h-12 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

const OrdersPage = () => {
  const navigate = useNavigate();
  const { orders, loading, error } = useMyOrders();

  const [term, setTerm] = useState("");
  const [period, setPeriod] = useState("all");
  const [status, setStatus] = useState<"all" | OrderStatus>("all");
  const [now] = useState(() => Date.now());

  const days = PERIODS.find((item) => item.value === period)?.days ?? 0;
  const normalizedTerm = term.trim().toLowerCase();

  const filtered = (orders ?? []).filter((order) => {
    if (status !== "all" && order.status !== status) return false;
    if (days && now - new Date(order.createdAt).getTime() > days * DAY_MS)
      return false;
    if (!normalizedTerm) return true;

    return (
      formatOrderNumber(order.id).toLowerCase().includes(normalizedTerm) ||
      order.items.some((item) =>
        item.digitalModel.title.toLowerCase().includes(normalizedTerm),
      )
    );
  });

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Meus pedidos
        </h1>
        <p className="text-[15px] text-ink-muted">
          Acesse os modelos digitais adquiridos e os detalhes de cada compra.
        </p>
      </div>

      <div className="grid grid-cols-[1fr_220px_220px] items-end gap-4">
        <TextField
          label="Buscar pedido"
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Número da compra ou modelo"
          icon={<Search size={18} className="text-ink-muted" aria-hidden />}
        />

        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Período
          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            className={selectClass}
          >
            {PERIODS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Status
          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as "all" | OrderStatus)
            }
            className={selectClass}
          >
            <option value="all">Todos os pedidos</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {orderStatusInfo[value].label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && <CardListSkeleton label="Carregando pedidos..." />}
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      {orders && (
        <>
          {filtered.length === 0 ? (
            <p className="text-[15px] text-ink-muted">
              {orders.length === 0
                ? "Você ainda não fez nenhuma compra."
                : "Nenhum pedido encontrado para esses filtros."}
            </p>
          ) : (
            <div className="flex flex-col gap-6 animate-fade-up">
              {filtered.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </div>
          )}

          <div className="flex items-center justify-between">
            <p className="text-[13px] text-ink-muted">
              {filtered.length}{" "}
              {filtered.length === 1
                ? "pedido encontrado"
                : "pedidos encontrados"}
            </p>
            <Button variant="secondary" onClick={() => navigate("/catalogo")}>
              Explorar modelos
            </Button>
          </div>
        </>
      )}
    </>
  );
};

export default OrdersPage;
