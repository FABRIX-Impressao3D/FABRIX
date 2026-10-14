import { Link, Navigate, useNavigate } from "react-router";
import type { CartItem } from "../types/cart";
import Container from "../components/ui/Container";
import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import Breadcrumb from "../components/ui/Breadcrumb";
import Button from "../components/ui/Button";
import CheckoutSteps from "../components/checkout/CheckoutSteps";
import CartItemRow from "../components/cart/CartItemRow";
import InfoField from "../components/ui/InfoField";
import Notice from "../components/ui/Notice";
import { ArrowRight, Layers3, ShieldCheck } from "lucide-react";
import { formatPrice } from "../lib/format";
import { getErrorMessage } from "../lib/api";

// Agrupa os itens por vendedor mantendo a ordem em que aparecem.
const groupBySeller = (items: CartItem[]) => {
  const groups = new Map<string, { sellerName: string; items: CartItem[] }>();

  items.forEach((item) => {
    const seller = item.digitalModel.seller;
    const group = groups.get(seller.id) ?? {
      sellerName: seller.name,
      items: [],
    };
    group.items.push(item);
    groups.set(seller.id, group);
  });

  return [...groups.entries()];
};

const CartPage = () => {
  const navigate = useNavigate();
  const { status } = useAuth();
  const { cart, loading, failed, removeItem } = useCart();

  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (status === "guest") {
    return <Navigate to="/login" state={{ from: "/carrinho" }} replace />;
  }

  const handleRemove = async (itemId: string) => {
    setRemovingId(itemId);
    setError(null);

    try {
      await removeItem(itemId);
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível remover o item."));
    } finally {
      setRemovingId(null);
    }
  };

  const groups = cart ? groupBySeller(cart.items) : [];
  const count = cart?.itemCount ?? 0;
  const isEmpty = cart !== null && count === 0;
  const modelsLabel = count === 1 ? "modelo digital" : "modelos digitais";

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb
        items={[{ label: "Início", to: "/" }, { label: "Carrinho" }]}
      />
      <div className="flex flex-col gap-2">
        <h1 className="text-[34px] leading-[1.45] font-bold text-ink">
          Seu carrinho
        </h1>
        {count > 0 && (
          <p className="text-[15px] text-ink-muted">
            {count} {modelsLabel}{" "}
            {count === 1 ? "está pronto" : "estão prontos"} para download.
            Acesse-{count === 1 ? "o" : "os"} na sua conta após o pagamento.
          </p>
        )}
      </div>

      {(loading || status === "loading") && (
        <p role="status" className="text-sm text-ink-muted">
          Carregando carrinho...
        </p>
      )}

      {failed && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          Não foi possível carregar o carrinho. Recarregue a página para tentar
          de novo.
        </p>
      )}

      {isEmpty && (
        <div className="flex flex-col items-start gap-4 rounded-xl border border-line bg-card p-6">
          <p className="text-[15px] text-ink-muted">Seu carrinho está vazio.</p>
          <Button onClick={() => navigate("/catalogo")}>
            Explorar o catálogo
          </Button>
        </div>
      )}

      {cart && count > 0 && (
        <>
          <CheckoutSteps current={1} />

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
            >
              {error}
            </p>
          )}

          <div className="flex items-start gap-7">
            <div className="flex min-w-0 flex-1 flex-col gap-6">
              {groups.map(([sellerId, group]) => (
                <section
                  key={sellerId}
                  className="flex flex-col gap-5 rounded-xl border border-line bg-card p-6"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-ink">
                      Modelos digitais • {group.sellerName}
                    </h2>
                    <p className="text-xs text-ink-muted">
                      {group.items.length}{" "}
                      {group.items.length === 1 ? "arquivos" : "arquivos"}
                    </p>
                  </div>

                  <div className="h-px bg-line" />

                  {group.items.map((item, index) => (
                    <div key={item.id} className="flex flex-col gap-5">
                      {index > 0 && <div className="h-px bg-line" />}
                      <CartItemRow
                        item={item}
                        removing={removingId === item.id}
                        onRemove={handleRemove}
                      />
                    </div>
                  ))}
                </section>
              ))}

              <section className="flex flex-col gap-5 rounded-xl border border-line bg-card p-6">
                <h2 className="text-xl font-semibold text-ink">
                  Acesso digital e impressão opcional
                </h2>
                <div className="flex flex-col gap-4">
                  <dl>
                    <InfoField label="Acesso digital">
                      Pela sua conta FABRIX
                    </InfoField>
                  </dl>
                  <p className="text-[13px] text-ink-muted">
                    Arquivos liberados após pagamento
                  </p>
                </div>

                <div className="h-px bg-line" />

                <div className="flex flex-col gap-1">
                  <p className="text-sm font-semibold text-ink">
                    Acesso imediato após pagamento
                  </p>
                  <p className="text-xs text-ink-muted">
                    Licença conforme anúncio do modelo • Download disponível na
                    sua conta
                  </p>
                </div>
              </section>

              <Notice
                icon={<Layers3 size={20} className="text-action" aria-hidden />}
                title="Você está comprando arquivos digitais"
              >
                Nenhuma peça física será enviada. A impressão é um serviço
                opcional, contratado separadamente.
              </Notice>

              <Link
                to="/catalogo"
                className="text-sm font-semibold text-action"
              >
                ← Continuar comprando
              </Link>
            </div>

            {/*Resumo*/}

            <aside className="flex w-90 shrink-0 flex-col gap-5 rounded-xl border border-line bg-card p-6">
              <h2 className="text-xl leading-[1.45] font-semibold text-ink">
                Resumo do pedido
              </h2>

              <p className="text-[13px] text-ink-muted">
                {count} {modelsLabel}
                {groups.length === 1 ? ` • ${groups[0][1].sellerName}` : ""}
              </p>

              <div className="flex items-start justify-between text-ink">
                <span className="text-sm">Subtotal</span>
                <span className="text-[15px] font-semibold">
                  {formatPrice(cart.totalPriceCents)}
                </span>
              </div>

              <div className="h-px bg-line" />

              <div className="flex items-center justify-between text-ink">
                <span className="text-[15px] font-semibold">Total</span>
                <span className="text-[26px] leading-[1.45] font-bold">
                  {formatPrice(cart.totalPriceCents)}
                </span>
              </div>

              <Button
                fullWidth
                icon={<ArrowRight size={18} aria-hidden />}
                onClick={() => navigate("/checkout")}
              >
                Ir para o checkout
              </Button>

              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <ShieldCheck size={17} className="text-success" aria-hidden />
                Seus dados protegidos
              </div>
            </aside>
          </div>
        </>
      )}
    </Container>
  );
};

export default CartPage;
