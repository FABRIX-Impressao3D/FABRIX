import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import Breadcrumb from "../components/ui/Breadcrumb";
import Button from "../components/ui/Button";
import Container from "../components/ui/Container";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import useModel from "../hooks/useModel";
import { getErrorMessage } from "../lib/api";
import { formatPrice } from "../lib/format";

const ProductPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { status } = useAuth();
  const { addItem } = useCart();
  const { model, loading, error } = useModel(id);

  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [adding, setAdding] = useState(false);

  const handleAddToCart = async () => {
    if (!model) return;

    if (status !== "authenticated") {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }

    setAdding(true);
    setFeedback(null);

    try {
      await addItem(model.id);
      setFeedback({ ok: true, text: "Produto adicionado ao carrinho." });
    } catch (err) {
      setFeedback({
        ok: false,
        text: getErrorMessage(err, "Não foi possível adicionar ao carrinho."),
      });
    } finally {
      setAdding(false);
    }
  };

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb
        items={[
          { label: "Início", to: "/" },
          { label: "Catálogo", to: "/catalogo" },
          { label: model?.title ?? "Produto" },
        ]}
      />

      {loading && (
        <p role="status" className="text-sm text-ink-muted">
          Carregando produto...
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

      {model && (
        <div className="flex max-w-xl flex-col gap-4">
          <h1 className="text-[34px] leading-[1.45] font-bold text-ink">
            {model.title}
          </h1>
          <p className="text-[22px] font-bold text-ink">
            {formatPrice(model.priceCents)}
          </p>
          <p className="text-sm text-ink-muted">{model.description}</p>

          {feedback && (
            <p
              role={feedback.ok ? "status" : "alert"}
              className={`rounded-lg px-4 py-3 text-[13px] font-semibold ${
                feedback.ok
                  ? "bg-success-soft text-success"
                  : "bg-warning-soft text-warning"
              }`}
            >
              {feedback.text}
            </p>
          )}

          <Button fullWidth disabled={adding} onClick={handleAddToCart}>
            {adding ? "Adicionando..." : "Adicionar ao carrinho"}
          </Button>
        </div>
      )}
    </Container>
  );
};

export default ProductPage;
