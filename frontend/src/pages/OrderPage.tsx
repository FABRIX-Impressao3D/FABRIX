import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import OrderItemRow from "../components/orders/OrderItemRow";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import { useCart } from "../contexts/CartContext";
import useOrder from "../hooks/useOrder";
import { getErrorMessage } from "../lib/api";
import { formatDate, formatOrderNumber, formatPrice } from "../lib/format";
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
  paid: { label: "Aprovado", tone: "success" },
  canceled: { label: "Cancelado", tone: "neutral" },
};

const ACCESS_TEXT: Record<OrderStatus, string> = {
  paid: "Baixe os modelos 3D comprados e acesse orientações de uso e licença conforme o anúncio.",
  pending_payment:
    "Os arquivos ficam disponíveis assim que o pagamento for aprovado.",
  canceled: "Este pedido foi cancelado e não há arquivos disponíveis.",
};

const cardClass = "rounded-xl border border-line bg-card p-6";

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

  const sellers = order
    ? [...new Set(order.items.map((item) => item.seller.name))]
    : [];
  const status = order ? STATUS[order.status] : null;

  return (
    <>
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

      {order && status && (
        <>
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
                Compra digital #{formatOrderNumber(order.id)}
              </h1>
              <p className="text-[15px] text-ink-muted">
                Realizado em {formatDate(order.createdAt)} •{" "}
                {sellers.join(", ")}
              </p>
            </div>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">
              Acesso aos arquivos digitais
            </h2>
            <p className="text-[13px] text-ink-muted">
              {ACCESS_TEXT[order.status]}
            </p>
          </section>

          <section className={`${cardClass} flex flex-col gap-5`}>
            <h2 className="text-xl font-semibold text-ink">Modelos comprados</h2>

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
          </section>

          <div className="grid grid-cols-2 items-start gap-6">
            <section className={`${cardClass} flex flex-col gap-3`}>
              <h2 className="text-xl font-semibold text-ink">
                Downloads e orientações
              </h2>
              <p className="text-[13px] text-ink-muted">
                Os arquivos ficam disponíveis nesta compra após a aprovação do
                pagamento. Consulte os formatos e as recomendações fornecidos
                pelo criador.
              </p>
              <p className="text-[13px] text-ink">
                Licença de uso: consulte os termos do anúncio.
              </p>
            </section>

            <section className={`${cardClass} flex flex-col gap-4`}>
              <h2 className="text-xl font-semibold text-ink">Pagamento</h2>
              <div>
                <Badge tone={status.tone}>{status.label}</Badge>
              </div>
              <div className="flex items-center justify-between text-[13px] text-ink-muted">
                <span>Modelos digitais</span>
                <span>{formatPrice(order.subtotalCents)}</span>
              </div>
              {order.discountCents > 0 && (
                <div className="flex items-center justify-between text-[13px] text-success">
                  <span>Cupom {order.coupon?.code}</span>
                  <span>− {formatPrice(order.discountCents)}</span>
                </div>
              )}
              <div className="h-px bg-line" />
              <div className="flex items-center justify-between text-ink">
                <span className="text-[15px] font-semibold">Total</span>
                <span className="text-[17px] font-bold">
                  {formatPrice(order.totalPriceCents)}
                </span>
              </div>
            </section>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {order.status === "pending_payment" && (
              <>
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
              </>
            )}

            {order.status === "paid" && (
              <Button variant="secondary" onClick={() => navigate("/imprimir")}>
                Solicitar impressão
              </Button>
            )}

            {order.status === "canceled" && (
              <Button onClick={() => navigate("/catalogo")}>
                Explorar o catálogo
              </Button>
            )}
          </div>

          <p className="text-xs text-ink-muted">
            Precisa de ajuda com o arquivo ou a licença? Entre em contato com o
            criador. Impressão é um serviço separado.
          </p>
        </>
      )}
    </>
  );
};

export default OrderPage;