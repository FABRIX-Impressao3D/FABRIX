import {
  Box,
  Image as ImageIcon,
  Info,
  Rotate3d,
  ShoppingBag,
  Store,
} from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import FavoriteButton from "../components/catalog/FavoriteButton";
import ProductCard from "../components/catalog/ProductCard";
import MessageCreatorButton from "../components/messages/MessageCreatorButton";
import Badge from "../components/ui/Badge";
import Breadcrumb from "../components/ui/Breadcrumb";
import Button from "../components/ui/Button";
import Container from "../components/ui/Container";
import InfoField from "../components/ui/InfoField";
import Notice from "../components/ui/Notice";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import useModel from "../hooks/useModel";
import usePageTitle from "../hooks/usePageTitle";
import useRelatedModels from "../hooks/useRelatedModels";
import { getErrorMessage } from "../lib/api";
import { formatPrice } from "../lib/format";
import { getCreator } from "../services/catalogService";
import type { Creator } from "../types/catalog";
import LoadingState from "../components/ui/LoadingState";
import Skeleton from "../components/ui/Skeleton";

// Sem rede (ou com o site atualizado no meio) o download do viewer falha:
// o aviso fica no quadro, sem levar a página inteira para a ErrorPage.
const ViewerUnavailable = () => (
  <div className="flex aspect-660/540 flex-col items-center justify-center gap-4 rounded-xl bg-blue-soft p-6 text-center">
    <Box size={64} className="text-action/40" aria-hidden />
    <p
      role="alert"
      className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
    >
      Não foi possível carregar a visualização 3D. Verifique a conexão e
      recarregue a página.
    </p>
  </div>
);

// O three.js pesa ~600 KB: só baixa quando a pessoa pede o 3D.
const ModelViewer = lazy(() =>
  import("../components/catalog/ModelViewer").catch(() => ({
    default: ViewerUnavailable,
  })),
);

// Formatos que o visualizador abre (o .zip fica só com a imagem).
const PREVIEW_FORMATS = new Set(["STL", "OBJ", "3MF"]);

const viewButtonClass = (active: boolean) =>
  `inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-[13px] font-semibold ${
    active
      ? "border-action bg-action text-white"
      : "border-line bg-card text-navy hover:bg-page"
  }`;

type Tab = "description" | "creator";

const TABS: { value: Tab; label: string }[] = [
  { value: "description", label: "Descrição" },
  { value: "creator", label: "Sobre o criador" },
];

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { status } = useAuth();
  const { cart, addItem } = useCart();
  const { model, loading, error } = useModel(id);
  const related = useRelatedModels(model);
  usePageTitle(model?.title ?? "Produto");

  const [tab, setTab] = useState<Tab>("description");
  const [creator, setCreator] = useState<Creator | null>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [viewer, setViewer] = useState(false);
  // A resposta do carrinho pode chegar depois de a pessoa abrir outro produto.
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const sellerId = model?.sellerId;

  useEffect(() => {
    if (!sellerId) return;

    let active = true;

    getCreator(sellerId)
      .then((data) => {
        if (active) setCreator(data);
      })
      .catch(() => {
        // a aba "Sobre o criador" mostra a mensagem de indisponível
      });

    return () => {
      active = false;
    };
  }, [sellerId]);

  // Descarta o criador de outro produto enquanto o atual carrega.
  const creatorInfo = creator && creator.id === sellerId ? creator : null;

  const inCart =
    cart?.items.some((item) => item.digitalModel.id === model?.id) ?? false;

  const handlePurchase = async (goToCart: boolean) => {
    if (!model) return;

    if (status !== "authenticated") {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }

    if (inCart) {
      navigate("/carrinho");
      return;
    }

    setBusy(true);
    setFeedback(null);

    try {
      await addItem(model.id);
      if (!mountedRef.current) return;
      if (goToCart) {
        navigate("/carrinho");
      } else {
        setFeedback({ ok: true, text: "Modelo adicionado ao carrinho." });
      }
    } catch (err) {
      setFeedback({
        ok: false,
        text: getErrorMessage(err, "Não foi possível adicionar ao carrinho."),
      });
    } finally {
      setBusy(false);
    }
  };

  const category = model?.categories[0];
  const canPreview = PREVIEW_FORMATS.has(model?.fileFormat ?? "");
  const show3d = canPreview && viewer;

  const breadcrumb = [
    { label: "Início", to: "/" },
    { label: "Catálogo", to: "/catalogo" },
    ...(category
      ? [{ label: category.name, to: `/catalogo?categoria=${category.slug}` }]
      : []),
    { label: model?.title ?? "Modelo" },
  ];

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb items={breadcrumb} />

      {loading && (
        <LoadingState
          label="Carregando modelo..."
          className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-12"
        >
          <Skeleton className="aspect-660/540 w-full rounded-xl lg:w-1/2 lg:shrink-0 xl:w-165" />
          <div className="flex flex-1 flex-col gap-4">
            <Skeleton className="h-6 w-28 rounded-full" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-px w-full" />
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </LoadingState>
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
        <>
          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="Este é um modelo digital para impressão 3D"
          >
            Nenhum produto físico será enviado. Após aprovação do pagamento,
            você receberá acesso ao arquivo digital e poderá imprimir em sua
            própria impressora ou usar a tela “Imprimir meu arquivo” para
            encaminhar a produção.
          </Notice>

          {/* Imagem e compra lado a lado a partir de lg; a imagem mantém a
              proporção do Figma (660×540) em qualquer largura. */}
          <div className="flex animate-fade-up flex-col gap-8 lg:flex-row lg:items-start lg:gap-12">
            <div className="flex w-full flex-col gap-4 lg:w-1/2 lg:shrink-0 xl:w-165">
              {canPreview && (
                <div
                  role="group"
                  aria-label="Modo de visualização"
                  className="flex flex-wrap gap-2"
                >
                  <button
                    type="button"
                    aria-pressed={!show3d}
                    onClick={() => setViewer(false)}
                    className={viewButtonClass(!show3d)}
                  >
                    <ImageIcon size={16} aria-hidden />
                    Imagem
                  </button>
                  <button
                    type="button"
                    aria-pressed={show3d}
                    onClick={() => setViewer(true)}
                    className={viewButtonClass(show3d)}
                  >
                    <Rotate3d size={16} aria-hidden />
                    Ver em 3D
                  </button>
                </div>
              )}

              {show3d ? (
                <Suspense
                  fallback={
                    <Skeleton className="aspect-660/540 w-full rounded-xl" />
                  }
                >
                  <ModelViewer
                    key={model.id}
                    modelId={model.id}
                    title={model.title}
                  />
                </Suspense>
              ) : (
                <div className="flex aspect-660/540 items-center justify-center overflow-hidden rounded-xl bg-blue-soft">
                  {model.thumbnailUrl ? (
                    <img
                      src={model.thumbnailUrl}
                      alt={model.title}
                      className="size-full object-cover"
                    />
                  ) : (
                    <Box size={96} className="text-action/40" aria-hidden />
                  )}
                </div>
              )}

              <p className="text-xs text-ink-muted">
                {show3d
                  ? "Este é o arquivo que você recebe na compra. Arraste para girar e use a roda do mouse ou dois dedos para aproximar."
                  : "Prévia ilustrativa de uma possível impressão. A compra inclui apenas o modelo digital."}
              </p>
            </div>

            {/* Informações e compra */}
            <div className="flex min-w-0 flex-1 flex-col gap-5">
              <div>
                <Badge>Arquivo digital</Badge>
              </div>

              <div className="flex flex-col gap-2">
                <h1 className="text-[28px] leading-tight font-bold text-ink sm:text-4xl sm:leading-[1.45]">
                  {model.title}
                </h1>

                <p className="text-[15px] text-ink-muted">
                  Modelo 3D para impressão em sua própria impressora ou
                  encaminhamento para produção.
                </p>

                <div className="flex items-center gap-2 text-[13px]">
                  <Store size={17} className="text-ink" aria-hidden />
                  <span className="text-ink">Vendido por</span>
                  <Link
                    to={`/criadores/${model.sellerId}`}
                    className="font-semibold text-action"
                  >
                    {model.seller?.name ?? "Criador"}
                  </Link>
                </div>
              </div>

              <div className="h-px bg-line" />

              <div className="flex flex-col gap-1">
                <p className="text-3xl leading-[1.45] font-bold text-ink sm:text-4xl">
                  {formatPrice(model.priceCents)}
                </p>
                <p className="text-[13px] text-ink-muted">
                  acesso ao arquivo digital após aprovação do pagamento
                </p>
                <p className="text-xs text-success">
                  Consulte a licença de uso do modelo
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <p className="text-sm font-semibold text-ink">
                  Arquivo digital
                </p>

                <dl className="flex flex-col gap-3">
                  <div className="flex gap-3">
                    {model.fileFormat && (
                      <InfoField label="Formato">{model.fileFormat}</InfoField>
                    )}
                    <InfoField label="Conteúdo">Arquivo 3D</InfoField>
                  </div>
                  <div className="flex gap-4">
                    <InfoField label="Licença">Conforme o anúncio</InfoField>
                    <InfoField label="Acesso">
                      Após aprovação do pagamento
                    </InfoField>
                  </div>
                </dl>
              </div>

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

              <Button
                fullWidth
                disabled={busy}
                icon={<ShoppingBag size={18} aria-hidden />}
                onClick={() => handlePurchase(false)}
              >
                {busy
                  ? "Adicionando..."
                  : inCart
                    ? "Ver no carrinho"
                    : "Adicionar ao carrinho"}
              </Button>

              <Button
                variant="secondary"
                fullWidth
                disabled={busy}
                onClick={() => handlePurchase(true)}
              >
                Comprar agora
              </Button>

              <FavoriteButton digitalModelId={model.id} />

              {/* Impressão opcional */}
              <section className="flex flex-col gap-5 rounded-xl border border-line bg-card p-5 sm:p-6">
                <h2 className="text-xl font-semibold text-ink">
                  Impressão opcional
                </h2>

                <p className="text-[13px] text-ink-muted">
                  Depois de adquirir o arquivo, imprima por conta própria ou
                  solicite o serviço em “Imprimir meu arquivo”. O orçamento e a
                  entrega física são separados.
                </p>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <dl className="flex flex-1">
                    <InfoField label="Disponibilidade">
                      Arquivo pronto para download
                    </InfoField>
                  </dl>
                  <Button
                    variant="secondary"
                    onClick={() => navigate(`/imprimir?modelo=${model.id}`)}
                  >
                    Solicitar impressão
                  </Button>
                </div>

                <div className="flex items-start justify-between gap-3 text-[13px] text-ink">
                  <span>Serviço contratado separadamente</span>
                  <span className="shrink-0 font-semibold">Sob orçamento</span>
                </div>
              </section>
            </div>
          </div>

          {/* Abas */}
          <section className="flex flex-col gap-5 rounded-xl border border-line bg-card p-5 sm:p-6">
            <div role="tablist" className="flex gap-6 text-[15px] sm:gap-9">
              {TABS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.value}
                  onClick={() => setTab(item.value)}
                  className={
                    tab === item.value
                      ? "font-semibold text-action"
                      : "text-ink-muted hover:text-ink"
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="h-px bg-line" />

            <div role="tabpanel">
              {tab === "description" ? (
                <p className="text-[15px] leading-[1.45] whitespace-pre-line text-ink-muted">
                  {model.description}
                </p>
              ) : creatorInfo ? (
                <div className="flex flex-col gap-2">
                  <p className="text-[22px] leading-[1.45] font-semibold text-ink">
                    {creatorInfo.name}
                  </p>
                  <p className="text-[13px] text-ink-muted">
                    {creatorInfo.followersCount}{" "}
                    {creatorInfo.followersCount === 1
                      ? "seguidor"
                      : "seguidores"}
                  </p>
                  <Link
                    to={`/criadores/${creatorInfo.id}`}
                    className="text-[13px] font-semibold text-action"
                  >
                    Ver perfil do criador →
                  </Link>
                  <div className="pt-2">
                    <MessageCreatorButton
                      creatorId={creatorInfo.id}
                      digitalModelId={model.id}
                      label="Falar com o criador"
                      size="sm"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-[15px] text-ink-muted">
                  As informações do criador não estão disponíveis no momento.
                </p>
              )}
            </div>
          </section>

          {/* Sugestões */}
          {related.length > 0 && (
            <section className="flex flex-col gap-6">
              <h2 className="text-2xl leading-tight font-bold text-ink sm:text-[34px] sm:leading-[1.45]">
                Modelos digitais que também podem combinar com você
              </h2>

              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
                {related.map((item) => (
                  <ProductCard key={item.id} model={item} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </Container>
  );
};

// A rota não remonta ao trocar de produto (relacionados, voltar): a key zera
// aviso do carrinho, aba e visualizador de uma vez.
const ProductPage = () => {
  const { id } = useParams();

  return <ProductDetails key={id} />;
};

export default ProductPage;
