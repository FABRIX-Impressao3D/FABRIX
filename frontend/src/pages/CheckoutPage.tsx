import { ArrowRight, CreditCard, ShieldCheck, Tag, Truck } from "lucide-react";
import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import CheckoutSteps from "../components/checkout/CheckoutSteps";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import CardListSkeleton from "../components/ui/CardListSkeleton";
import Checkbox from "../components/ui/Checkbox";
import Container from "../components/ui/Container";
import InfoField from "../components/ui/InfoField";
import Notice from "../components/ui/Notice";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import { getErrorMessage } from "../lib/api";
import { formatPrice } from "../lib/format";
import {
  createCheckoutSession,
  createOrder,
  getPaymentOptions,
  validateCoupon,
} from "../services/orderService";
import type { CouponPreview } from "../types/order";
import TextField from "../components/ui/TextField";

// Pedido levado ao Stripe nesta aba. Quem volta pelo botão do navegador
// encontra o carrinho já esvaziado: o caminho certo é a página do pedido.
const PENDING_ORDER_KEY = "fabrix:pedido-no-pagamento";
const PENDING_ORDER_NOTICE =
  "Este é o pedido que você levou para o pagamento. Se não concluiu, pague por aqui.";

const readPendingOrder = (): string | null => {
  try {
    return sessionStorage.getItem(PENDING_ORDER_KEY);
  } catch {
    return null;
  }
};

const writePendingOrder = (orderId: string | null) => {
  try {
    if (orderId) sessionStorage.setItem(PENDING_ORDER_KEY, orderId);
    else sessionStorage.removeItem(PENDING_ORDER_KEY);
  } catch {
    // sem armazenamento: só perde o atalho para o pedido
  }
};

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { cart, loading } = useCart();

  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [couponCode, setCouponCode] = useState("");
  const [coupon, setCoupon] = useState<CouponPreview | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [installments, setInstallments] = useState(false);
  // Lido uma vez ao abrir; o efeito abaixo limpa para não valer de novo.
  const [pendingOrder] = useState(readPendingOrder);

  useEffect(() => {
    writePendingOrder(null);

    // Voltar do Stripe pode restaurar esta página da memória (bfcache), com
    // o botão ainda em "Aguarde..." e o carrinho antigo na tela.
    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;

      const orderId = readPendingOrder();
      writePendingOrder(null);
      if (orderId) {
        navigate(`/conta/pedidos/${orderId}`, {
          replace: true,
          state: { notice: PENDING_ORDER_NOTICE },
        });
      } else {
        setBusy(false);
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, [navigate]);

  useEffect(() => {
    let active = true;

    getPaymentOptions()
      .then((options) => {
        if (active) setInstallments(options.installmentsEnabled);
      })
      .catch(() => {
        // sem o aviso de parcelamento; o pagamento segue normal
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading || !user) {
    return (
      <Container className="py-12">
        <CardListSkeleton label="Carregando..." count={2} />
      </Container>
    );
  }

  // Sem itens não há o que pagar. (Não dispara durante o envio: o carrinho só
  // é recarregado nas páginas seguintes.)
  if (!cart || cart.items.length === 0) {
    return pendingOrder ? (
      <Navigate
        to={`/conta/pedidos/${pendingOrder}`}
        replace
        state={{ notice: PENDING_ORDER_NOTICE }}
      />
    ) : (
      <Navigate to="/carrinho" replace />
    );
  }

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
      // Congela os preços (e o cupom, revalidado no servidor) e esvazia o carrinho.
      const order = await createOrder(coupon?.code);
      orderId = order.id;

      const session = await createCheckoutSession(order.id);

      if (session.paid || !session.url) {
        navigate(`/pedidos/${order.id}/sucesso`, { replace: true });
        return;
      }

      // O pagamento acontece no Stripe, fora do nosso site.
      writePendingOrder(order.id);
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

  const handleApplyCoupon = async () => {
    const code = couponCode.trim();
    if (!code) return;

    setCouponBusy(true);
    setCouponError(null);

    try {
      setCoupon(await validateCoupon(code));
      setCouponCode("");
    } catch (err) {
      setCoupon(null);
      setCouponError(getErrorMessage(err, "Não foi possível aplicar o cupom."));
    } finally {
      setCouponBusy(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCoupon(null);
    setCouponError(null);
  };

  // O cupom foi calculado sobre o carrinho de quando foi aplicado.
  const discountCents = coupon?.discountCents ?? 0;
  const totalCents = cart.totalPriceCents - discountCents;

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

            {coupon && (
              <div className="flex items-start justify-between text-success">
                <span className="flex items-center gap-1.5 text-sm">
                  <Tag size={15} aria-hidden />
                  Cupom {coupon.code}
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-xs text-action underline"
                  >
                    remover
                  </button>
                </span>
                <span className="text-[15px] font-semibold">
                  − {formatPrice(discountCents)}
                </span>
              </div>
            )}

            {!coupon && (
              <div className="flex flex-col gap-2">
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <TextField
                      label="Cupom de desconto"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplyCoupon();
                        }
                      }}
                      placeholder="Digite o código"
                      autoCapitalize="characters"
                      maxLength={32}
                    />
                  </div>
                  <Button
                    variant="secondary"
                    disabled={couponBusy || !couponCode.trim()}
                    onClick={handleApplyCoupon}
                  >
                    {couponBusy ? "..." : "Aplicar"}
                  </Button>
                </div>
                {couponError && (
                  <p role="alert" className="text-xs font-semibold text-warning">
                    {couponError}
                  </p>
                )}
              </div>
            )}

            <div className="h-px bg-line" />

            <div className="flex items-center justify-between text-ink">
              <span className="text-[15px] font-semibold">Total</span>
              <span className="text-[26px] leading-[1.45] font-bold">
                {formatPrice(totalCents)}
              </span>
            </div>

            {installments && totalCents > 0 && (
              <p className="flex items-center gap-2 text-xs text-ink-muted">
                <CreditCard size={15} className="text-action" aria-hidden />
                No cartão, você poderá escolher o parcelamento na próxima etapa.
              </p>
            )}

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
