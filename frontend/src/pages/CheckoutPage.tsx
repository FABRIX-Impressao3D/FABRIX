import { ArrowRight, ShieldCheck, Truck } from "lucide-react";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router";
import CheckoutSteps from "../components/checkout/CheckoutSteps";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Checkbox from "../components/ui/Checkbox";
import Container from "../components/ui/Container";
import InfoField from "../components/ui/InfoField";
import Notice from "../components/ui/Notice";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import { getErrorMessage } from "../lib/api";
import { formatPrice } from "../lib/format";
import { createCheckoutSession, createOrder } from "../services/orderService";

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { cart, loading } = useCart();

  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading || !user) {
    return (
      <Container className="py-12">
        <p role="status" className="text-sm text-ink-muted">
          Carregando...
        </p>
      </Container>
    );
  }

  // Sem itens não há o que pagar. (Não dispara durante o envio: o carrinho só
  // é recarregado nas páginas seguintes.)
  if (!cart || cart.items.length === 0)
    return <Navigate to="/carrinho" replace />;

  const count = cart.itemCount;
  const sellers = new Set(
    cart.items.map((item) => item.digitalModel.seller.id),
  );
  const firstSeller = cart.items[0].digitalModel.seller.name;

  const handleContinue = async () => {
    setBusy(true);
    setError(null);

    let orderId: string | null = null;

    try {
      const order = await createOrder(); // congela os preços e esvazia o carrinho
      orderId = order.id;

      const session = await createCheckoutSession(order.id);

      if (session.paid || !session.url) {
        navigate(`/conta/pedidos/${order.id}/sucesso`, { replace: true });
        return;
      }

      // O pagamento acontece no Stripe, fora do nosso site.
      window.location.assign(session.url);
    } catch (err) {
      if (orderId) {
        // O pedido existe (e o carrinho foi esvaziado): retoma pela página do pedido.
        navigate(`/conta/pedidos/${orderId}`, {
          replace: true,
          state: {
            notice: getErrorMessage(
              err,
              "Não foi possível iniciar o pagamento.",
            ),
          },
        });
        return;
      }

      setError(getErrorMessage(err, "Não foi possível criar o pedido."));
      setBusy(false);
    }
  };

  const handleSwitchAccount = async () => {
    await logout();
    navigate("/login", { state: { from: "/checkout" } });
  };

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <CheckoutSteps current={2} />

      <div className="flex flex-col gap-2">
        <h1 className="text-[34px] leading-[1.45] font-bold text-ink">
          Dados e acesso digital
        </h1>
        <p className="text-[15px] text-ink-muted">
          Confira seus dados, acesso e como baixar seus modelos digitais após a
          compra.
        </p>
      </div>

      <div className="flex items-start gap-7">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <section className="flex flex-col gap-5 rounded-xl border border-line bg-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[22px] leading-[1.45] font-semibold text-ink">
                Dados de identificação
              </h2>
              <Badge>Acesso pela conta</Badge>
            </div>

            <dl className="grid grid-cols-2 gap-4">
              <InfoField label="Nome completo">{user.name}</InfoField>
              <InfoField label="E-mail de acesso">{user.email}</InfoField>
            </dl>

            <Checkbox
              label="Li e aceito os termos de compra e a política de privacidade."
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
            />

            <p className="text-xs text-ink-muted">
              Acesso liberado após confirmação do pagamento
            </p>
          </section>

          <section className="flex flex-col gap-5 rounded-xl border border-line bg-card p-6">
            <h2 className="text-[22px] leading-[1.45] font-semibold text-ink">
              Acesso digital
            </h2>

            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2.5">
                  <p className="text-[15px] font-semibold text-ink">
                    Acesso imediato
                  </p>
                  <Badge>Selecionada</Badge>
                </div>
                <p className="text-xs text-ink-muted">
                  Baixe seus modelos digitais após a confirmação do pagamento
                </p>
              </div>
              <p className="text-[15px] font-semibold text-ink">Grátis</p>
            </div>

            <div className="h-px bg-line" />

            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <p className="text-[15px] font-semibold text-ink">
                  Impressão separada
                </p>
                <p className="text-xs text-ink-muted">
                  Contrate impressão física em tela separada
                </p>
              </div>
              <p className="text-[15px] font-semibold text-ink">Opcional</p>
            </div>
          </section>

          <Notice
            icon={<Truck size={20} className="text-action" aria-hidden />}
            title="Acesso digital e impressão"
          >
            Baixe seus modelos digitais após o pagamento. A impressão física
            pode ser contratada em tela separada.
          </Notice>

          <div>
            <Button variant="secondary" onClick={() => navigate("/carrinho")}>
              ← Voltar ao carrinho
            </Button>
          </div>
        </div>

        <div className="flex w-90 shrink-0 flex-col gap-6">
          <aside className="flex flex-col gap-5 rounded-xl border border-line bg-card p-6">
            <h2 className="text-xl leading-[1.45] font-semibold text-ink">
              Resumo do pedido
            </h2>

            <p className="text-[13px] text-ink-muted">
              {count} {count === 1 ? "modelo digital" : "modelos digitais"}
              {sellers.size === 1 ? ` • ${firstSeller}` : ""}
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

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
              >
                {error}
              </p>
            )}

            <Button
              fullWidth
              disabled={!accepted || busy}
              icon={<ArrowRight size={18} aria-hidden />}
              onClick={handleContinue}
            >
              {busy ? "Aguarde..." : "Continuar para pagamento"}
            </Button>

            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <ShieldCheck size={17} className="text-success" aria-hidden />
              Seus dados protegidos
            </div>
          </aside>

          <section className="flex flex-col gap-3 rounded-xl border border-line bg-card p-6">
            <h2 className="text-xl leading-[1.45] font-semibold text-ink">
              Acesso digital
            </h2>
            <p className="text-[15px] font-semibold text-ink">{user.name}</p>
            <p className="text-[13px] text-ink-muted">{user.email}</p>
            <button
              type="button"
              onClick={handleSwitchAccount}
              className="self-start text-[13px] text-action"
            >
              Trocar conta
            </button>
          </section>
        </div>
      </div>
    </Container>
  );
};

export default CheckoutPage;
