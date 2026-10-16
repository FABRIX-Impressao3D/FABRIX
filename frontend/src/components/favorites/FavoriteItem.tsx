import { ShoppingBag } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { useCart } from "../../contexts/CartContext";
import { getErrorMessage } from "../../lib/api";
import { unfavoriteModel } from "../../services/favoriteService";
import type { DigitalModel } from "../../types/catalog";
import ModelPost from "../catalog/ModelPost";
import Button from "../ui/Button";

type FavoriteItemProps = { model: DigitalModel; onRemoved: () => void };

const FavoriteItem = ({ model, onRemoved }: FavoriteItemProps) => {
  const navigate = useNavigate();
  const { cart, addItem } = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inCart =
    cart?.items.some((item) => item.digitalModel.id === model.id) ?? false;

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError(null);

    try {
      await action();
    } catch (err) {
      setError(getErrorMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const handleCart = () =>
    run(async () => {
      if (inCart) {
        navigate("/carrinho");
        return;
      }
      await addItem(model.id);
    }, "Não foi possível adicionar ao carrinho.");

  const handleRemove = () =>
    run(async () => {
      await unfavoriteModel(model.id);
      onRemoved();
    }, "Não foi possível remover dos favoritos.");

  return (
    <div className="flex flex-col gap-2">
      <ModelPost
        model={model}
        actions={
          <div className="flex gap-2">
            <Button
              className="flex-1"
              disabled={busy}
              icon={<ShoppingBag size={16} aria-hidden />}
              onClick={handleCart}
            >
              {inCart ? "Ver no carrinho" : "Adicionar ao carrinho"}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={handleRemove}>
              Remover
            </Button>
          </div>
        }
      />
      {error && (
        <p role="alert" className="text-xs font-semibold text-warning">
          {error}
        </p>
      )}
    </div>
  );
};

export default FavoriteItem;
