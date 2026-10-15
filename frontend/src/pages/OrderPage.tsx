import { useState, useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import OrderItemRow from "../components/orders/OrderItemRow";
import Badge from "../components/ui/Badge";
import Breadcrumb from "../components/ui/Breadcrumb";
import Button from "../components/ui/Button";
import Container from "../components/ui/Container";
import { useCart } from "../contexts/CartContext";
import useOrder from "../hooks/useOrder";
import { getErrorMessage } from "../lib/api";
import { formatOrderNumber, formatPrice } from "../lib/format";
import {
  cancelOrder,
  createCheckoutSession,
  getDownload,
} from "../services/orderService";
import type { OrderStatus } from "../types/order";

const STATUS: Record<
  OrderStatus,
  { label: string; tone: "success" | "warning" | "neutral" }
> = {
  pending_payment: { label: "Aguardando pagamento", tone: "warning" },
  paid: { label: "Pagamento aprovado", tone: "success" },
  canceled: { label: "Cancelado", tone: "neutral" },
};

const OrderPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { reload } = useCart();
  const { order, loading, error, refresh } = useOrder(id);

  const initialNotice =
    (location.state as { notice?: string } | null)?.notice ?? null;

  const [message, setMessage] = useState<string | null>(initialNotice);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    reload();
  }, [reload]);

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setMessage(null);

    try {
      await action();
    } catch (err) {
      setMessage(getErrorMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const handlePay = () =>
    run(async () => {
      if (!order) return;
      const session = await createCheckoutSession(order.id);

      if (session.paid || !session.url) {
        refresh();
        return;
      }
      window.location.assign(session.url);
    }, "Não foi possível iniciar o pagamento.");

  const handleCancel = () =>
    run(async () => {
      if (!order) return;
      await cancelOrder(order.id);
      refresh();
    }, "Não foi possível cancelar o pedido.");

  const handleDownload = (digitalModelId: string) =>
    run(async () => {
      const authorization = await getDownload(digitalModelId);
      window.location.assign(authorization.downloadUrl);
    }, "Não foi possível gerar o download.");

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb
        items={[
          { label: "Início", to: "/" },
          {
            label: order ? `Pedido #${formatOrderNumber(order.id)}` : "Pedido",
          },
        ]}
      />

      {loading && (
        <p role="status" className="text-sm text-ink-muted">
          Carregando pedido...
        </p>
      )}

      {(error || message) && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error ?? message}
        </p>
      )}

      {order && (
        <>
          <div className="flex items-center gap-4">
            <h1 className="text-[34px] leading-[1.45] font-bold text-ink">
              Pedido #{formatOrderNumber(order.id)}
            </h1>
            <Badge tone={STATUS[order.status].tone}>
              {STATUS[order.status].label}
            </Badge>
          </div>

          <section className="flex flex-col gap-5 rounded-xl border border-line bg-card p-6">
            {order.items.map((item, index) => (
              <div key={item.id} className="flex flex-col gap-5">
                {index > 0 && <div className="h-px bg-line" />}
                <OrderItemRow
                  item={item}
                  note={
                    order.status === "paid"
                      ? "Acesso liberado na sua conta"
                      : undefined
                  }
                  action={
                    order.status === "paid" ? (
                      <div>
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() => handleDownload(item.digitalModelId)}
                        >
                          Baixar arquivo
                        </Button>
                      </div>
                    ) : undefined
                  }
                />
              </div>
            ))}

            <div className="h-px bg-line" />

            <div className="flex items-center justify-between text-ink">
              <span className="text-[15px] font-semibold">Total</span>
              <span className="text-[26px] leading-[1.45] font-bold">
                {formatPrice(order.totalPriceCents)}
              </span>
            </div>
          </section>

          {order.status === "pending_payment" && (
            <div className="flex items-center gap-3">
              <Button disabled={busy} onClick={handlePay}>
                {busy ? "Aguarde..." : "Pagar agora"}
              </Button>
              <Button
                variant="secondary"
                disabled={busy}
                onClick={handleCancel}
              >
                Cancelar pedido
              </Button>
            </div>
          )}

          {order.status === "canceled" && (
            <div>
              <Button onClick={() => navigate("/catalogo")}>
                Explorar o catálogo
              </Button>
            </div>
          )}
        </>
      )}
    </Container>
  );
};

export default OrderPage;
