import { Box, Check, MessageCircle, PackageCheck, Truck } from "lucide-react";
import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router";
import CheckoutSteps from "../components/checkout/CheckoutSteps";
import OrderItemRow from "../components/orders/OrderItemRow";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import CardListSkeleton from "../components/ui/CardListSkeleton";
import Container from "../components/ui/Container";
import Notice from "../components/ui/Notice";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import useOrder from "../hooks/useOrder";
import { formatOrderNumber, formatPrice } from "../lib/format";

const OrderSuccessPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { reload } = useCart();
  const { order, loading, error, exhausted } = useOrder(id, true);

  const isPaid = order?.status === "paid";

  // O servidor esvaziou o carrinho ao criar o pedido: sincroniza o contador.
  useEffect(() => {
    reload();
  }, [reload]);

  const firstName = user?.name.split(" ")[0] ?? "";
  const sellers = order
    ? new Set(order.items.map((item) => item.seller.id))
    : new Set<string>();

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <CheckoutSteps current={isPaid ? 4 : 3} />

      {loading && <CardListSkeleton label="Carregando pedido..." count={1} />}

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      {order && order.status === "pending_payment" && (
        <section
          role="status"
          className="flex flex-col items-center gap-3 rounded-xl bg-blue-soft px-8 py-12 text-center"
        >
          <h1 className="text-[28px] leading-[1.45] font-bold text-ink">
            {exhausted
              ? "Ainda estamos aguardando a confirmação"
              : "Confirmando seu pagamento..."}
          </h1>
          <p className="max-w-xl text-[15px] text-ink-muted">
            {exhausted
              ? "O pagamento pode levar alguns minutos para ser confirmado. Você pode acompanhar o pedido pela página dele."
              : "Isso costuma levar poucos segundos. Não feche esta página."}
          </p>
          {exhausted && (
            <Button
              variant="secondary"
              onClick={() => navigate(`/conta/pedidos/${order.id}`)}
            >
              Acompanhar o pedido
            </Button>
          )}
        </section>
      )}

      {order && order.status === "canceled" && (
        <section className="flex flex-col items-start gap-3 rounded-xl border border-line bg-card p-6">
          <h1 className="text-[28px] leading-[1.45] font-bold text-ink">
            Pedido cancelado
          </h1>
          <p className="text-[15px] text-ink-muted">
            Este pedido não foi concluído. Você pode montar um novo carrinho
            quando quiser.
          </p>
          <Button onClick={() => navigate("/catalogo")}>
            Explorar o catálogo
          </Button>
        </section>
      )}

      {order && isPaid && (
        <>
          <section className="flex flex-col items-center gap-3 rounded-xl bg-blue-soft px-8 py-8 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
              <Check size={28} aria-hidden />
            </span>

            <h1 className="text-[34px] leading-[1.45] font-bold text-ink">
              {firstName}, seus modelos digitais estão disponíveis!
            </h1>

            <p className="text-[15px] text-ink-muted">
              Baixe os arquivos agora ou solicite impressão em tela separada
              quando precisar.
            </p>

            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-ink">
                Pedido #{formatOrderNumber(order.id)}
              </span>
              <Badge tone="success">Pagamento aprovado</Badge>
            </div>
          </section>

          <div className="flex items-start gap-7">
            <section className="flex min-w-0 flex-1 flex-col gap-5 rounded-xl border border-line bg-card p-6">
              <h2 className="text-[22px] leading-[1.45] font-semibold text-ink">
                O que você comprou
              </h2>

              {order.items.map((item, index) => (
                <div key={item.id} className="flex flex-col gap-5">
                  {index > 0 && <div className="h-px bg-line" />}
                  <OrderItemRow
                    item={item}
                    note="Acesso liberado na sua conta"
                  />
                </div>
              ))}

              <div className="h-px bg-line" />

              <div className="flex items-center justify-between text-sm text-ink-muted">
                <span>
                  {sellers.size === 1
                    ? `Criador: ${order.items[0].seller.name}`
                    : ""}
                </span>
                <span className="text-[15px] font-semibold text-ink">
                  Total pago: {formatPrice(order.totalPriceCents)}
                  {order.discountCents > 0 &&
                    ` (cupom ${order.coupon?.code}: − ${formatPrice(order.discountCents)})`}
                </span>
              </div>
            </section>

            <aside className="flex w-100 shrink-0 flex-col gap-5 rounded-xl border border-line bg-card p-6">
              <h2 className="text-[22px] leading-[1.45] font-semibold text-ink">
                Próximos passos
              </h2>

              <div className="flex items-start gap-3">
                <PackageCheck
                  size={20}
                  className="mt-0.5 shrink-0 text-action"
                  aria-hidden
                />
                <div className="flex flex-col gap-1">
                  <p className="text-[15px] font-semibold text-ink">
                    Arquivos disponíveis para download
                  </p>
                  <p className="text-[13px] text-ink-muted">
                    Abra a página do pedido para baixar os modelos 3D comprados.
                  </p>
                </div>
              </div>

              <div className="h-px bg-line" />

              <div className="flex items-start gap-3">
                <Truck
                  size={20}
                  className="mt-0.5 shrink-0 text-action"
                  aria-hidden
                />
                <div className="flex flex-col gap-1">
                  <p className="text-[15px] font-semibold text-ink">
                    Solicite impressão em tela separada
                  </p>
                  <p className="text-[13px] text-ink-muted">
                    Use o serviço em “Imprimir meu arquivo”, com orçamento e
                    pagamento separados.
                  </p>
                </div>
              </div>
            </aside>
          </div>

          <div className="flex items-center gap-3">
            <Button
              icon={<Box size={18} aria-hidden />}
              onClick={() => navigate(`/conta/pedidos/${order.id}`)}
            >
              Acessar meus arquivos
            </Button>
            <Button variant="secondary" onClick={() => navigate("/catalogo")}>
              Continuar comprando
            </Button>
          </div>

          <Notice
            icon={
              <MessageCircle size={20} className="text-action" aria-hidden />
            }
            title="Precisa de alguma coisa?"
          >
            Use o número do pedido ao entrar em contato. Os detalhes ficam
            sempre na{" "}
            <Link
              to={`/conta/pedidos/${order.id}`}
              className="font-semibold text-action"
            >
              página do pedido
            </Link>
            .
          </Notice>
        </>
      )}
    </Container>
  );
};

export default OrderSuccessPage;
