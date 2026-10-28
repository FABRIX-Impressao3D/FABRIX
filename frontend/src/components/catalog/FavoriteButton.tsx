import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../lib/api";
import {
  favoriteModel,
  getInteractionState,
  unfavoriteModel,
} from "../../services/favoriteService";
import Button from "../ui/Button";

type State = { id: string; favorited: boolean };

const FavoriteButton = ({ digitalModelId }: { digitalModelId: string }) => {
  const { status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [state, setState] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pop, setPop] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") return;

    const controller = new AbortController();

    getInteractionState(digitalModelId, controller.signal)
      .then((result) =>
        setState({ id: digitalModelId, favorited: result.favorited }),
      )
      .catch(() => {
        // sem estado: o botão continua como "Favoritar"
      });

    return () => controller.abort();
  }, [digitalModelId, status]);

  const favorited =
    status === "authenticated" &&
    state?.id === digitalModelId &&
    state.favorited;

  const handleToggle = async () => {
    if (status !== "authenticated") {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const result = favorited
        ? await unfavoriteModel(digitalModelId)
        : await favoriteModel(digitalModelId);
      setState({ id: digitalModelId, favorited: result.favorited });
      if (result.favorited) setPop(true);
    } catch (err) {
      setError(
        getErrorMessage(err, "Não foi possível atualizar seus favoritos."),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="secondary"
        fullWidth
        disabled={busy}
        aria-pressed={favorited}
        icon={
          <Heart
            size={18}
            aria-hidden
            className={`${favorited ? "fill-action text-action" : ""} ${pop ? "animate-pop" : ""}`}
            onAnimationEnd={() => setPop(false)}
          />
        }
        onClick={handleToggle}
      >
        {favorited ? "Favoritado" : "Favoritar"}
      </Button>
      {error && (
        <p role="alert" className="text-xs font-semibold text-warning">
          {error}
        </p>
      )}
    </div>
  );
};

export default FavoriteButton;
