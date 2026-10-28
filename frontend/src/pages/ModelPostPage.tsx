import { Box, Info } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import CommentsPanel from "../components/catalog/CommentsPanel";
import ModelSocialBar from "../components/catalog/ModelSocialBar";
import ProductCard from "../components/catalog/ProductCard";
import MessageCreatorButton from "../components/messages/MessageCreatorButton";
import FollowButton from "../components/social/FollowButton";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import useResource from "../hooks/useResource";
import { getErrorMessage } from "../lib/api";
import { formatDate, formatPrice, getInitials } from "../lib/format";
import { getModel } from "../services/catalogService";
import { getFollowState } from "../services/creatorService";
import type { FollowState } from "../types/creator";
import Container from "../components/ui/Container";
import usePageTitle from "../hooks/usePageTitle";

const cardClass = "rounded-xl border border-line bg-card p-6";

// Espera a sessão: com login o modelo vem com likedByMe/favoritedByMe.
const loadModel = (arg: { id: string; auth: string }, signal: AbortSignal) =>
  arg.auth === "loading" ? Promise.resolve(null) : getModel(arg.id, signal);

const loadFollow = (creatorId: string | null, signal: AbortSignal) =>
  creatorId ? getFollowState(creatorId, signal) : Promise.resolve(null);

const ModelPostPage = () => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { status, user } = useAuth();
  const { cart, addItem } = useCart();

  const { data: model, error } = useResource(
    loadModel,
    { id, auth: status },
    "Não foi possível carregar o modelo.",
  );
  usePageTitle(model?.title ?? "Comunidade");
  const follow = useResource(
    loadFollow,
    status === "authenticated" && model ? model.sellerId : null,
    "",
  );

  const [followOverride, setFollowOverride] = useState<FollowState | null>(
    null,
  );
  const [commentsDelta, setCommentsDelta] = useState(0);
  const [buying, setBuying] = useState(false);
  const [buyError, setBuyError] = useState<string | null>(null);

  if (error) {
    return (
      <p
        role="alert"
        className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
      >
        {error}
      </p>
    );
  }
  if (!model) {
    return (
      <p role="status" className="text-sm text-ink-muted">
        Carregando post...
      </p>
    );
  }

  const creatorName = model.seller?.name ?? "Criador";
  const isOwner = user?.id === model.sellerId;
  const inCart =
    cart?.items.some((item) => item.digitalModel.id === model.id) ?? false;
  const commentsCount = (model.commentsCount ?? 0) + commentsDelta;
  const following =
    followOverride?.following ?? follow.data?.following ?? false;

  const meta = [
    model.categories[0]?.name,
    model.fileFormat && `Arquivo ${model.fileFormat}`,
    `Publicado em ${formatDate(model.createdAt)}`,
  ].filter(Boolean);

  const handleBuy = async () => {
    if (status !== "authenticated") {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    if (inCart) {
      navigate("/carrinho");
      return;
    }

    setBuying(true);
    setBuyError(null);
    try {
      await addItem(model.id);
      navigate("/carrinho");
    } catch (err) {
      setBuyError(
        getErrorMessage(err, "Não foi possível adicionar ao carrinho."),
      );
      setBuying(false);
    }
  };

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          {model.title}
        </h1>
        <p className="text-[15px] text-ink-muted">
          Um modelo para descobrir, comentar e comprar.
        </p>
      </div>

      <div className="grid grid-cols-[1fr_380px] items-start gap-6">
        <div className="flex flex-col gap-6">
          <article className={`${cardClass} flex flex-col gap-5`}>
            <div className="flex items-center gap-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-soft text-[15px] font-semibold text-action">
                {getInitials(creatorName)}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <Link
                  to={`/criadores/${model.sellerId}`}
                  className="truncate text-sm font-semibold text-ink hover:text-action"
                >
                  {creatorName}
                </Link>
                <p className="text-xs text-ink-muted">
                  {formatDate(model.createdAt)} • Criador verificado
                </p>
              </div>
              <FollowButton
                creatorId={model.sellerId}
                following={following}
                onChange={setFollowOverride}
                size="sm"
              />
            </div>

            <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-blue-soft">
              {model.thumbnailUrl ? (
                <img
                  src={model.thumbnailUrl}
                  alt={model.title}
                  className="size-full object-cover"
                />
              ) : (
                <Box size={64} className="text-action/40" aria-hidden />
              )}
            </div>

            <div className="flex flex-col gap-2">
              <h2 className="text-2xl font-semibold text-ink">{model.title}</h2>
              <p className="text-[13px] text-ink-muted">{meta.join(" • ")}</p>
              <p className="text-[15px] whitespace-pre-line text-ink-muted">
                {model.description}
              </p>
            </div>

            <ModelSocialBar
              model={model}
              commentsCount={commentsCount}
              onCommentsClick={() =>
                document
                  .getElementById("comentarios")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            />
          </article>

          <section
            id="comentarios"
            className={`${cardClass} flex scroll-mt-6 flex-col gap-4`}
          >
            <div className="flex flex-col gap-1">
              <h2 className="text-xl font-semibold text-ink">
                Comentários ({commentsCount})
              </h2>
              <p className="text-[13px] text-ink-muted">
                Participe da conversa. Dúvidas sobre medidas, materiais e
                cuidados são bem-vindas.
              </p>
            </div>
            <CommentsPanel
              modelId={model.id}
              sellerId={model.sellerId}
              onCountChange={(delta) =>
                setCommentsDelta((current) => current + delta)
              }
            />
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <ProductCard model={model} />

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">
              Leve essa ideia para casa
            </h2>
            <p className="text-[32px] leading-none font-bold text-ink">
              {formatPrice(model.priceCents)}
            </p>
            <p className="text-[13px] text-ink-muted">
              Arquivo digital, liberado para download após o pagamento.
            </p>

            {isOwner ? (
              <>
                <p className="text-[13px] text-ink-muted">Este modelo é seu.</p>
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() =>
                    navigate(`/vendedor/modelos/${model.id}/editar`)
                  }
                >
                  Editar modelo
                </Button>
              </>
            ) : (
              <>
                {buyError && (
                  <p
                    role="alert"
                    className="text-xs font-semibold text-warning"
                  >
                    {buyError}
                  </p>
                )}
                <Button fullWidth disabled={buying} onClick={handleBuy}>
                  {buying
                    ? "Adicionando..."
                    : inCart
                      ? "Ver no carrinho"
                      : `Comprar ${model.title}`}
                </Button>
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => navigate(`/imprimir?modelo=${model.id}`)}
                >
                  Pedir impressão à Fabrix
                </Button>
                <MessageCreatorButton
                  creatorId={model.sellerId}
                  digitalModelId={model.id}
                  label="Falar com o criador"
                  fullWidth
                />
                <p className="text-xs text-ink-muted">
                  Vendido por {creatorName}. Confira os detalhes antes de
                  finalizar.
                </p>
              </>
            )}
          </section>

          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="Curtir não é favoritar"
          >
            Curtir demonstra apoio ao criador. Favoritar salva o modelo na sua
            conta para encontrar depois.
          </Notice>
        </aside>
      </div>
    </Container>
  );
};

export default ModelPostPage;
