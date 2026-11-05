import { Box, Image as ImageIcon, Rotate3d } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import type { DigitalModel } from "../../types/catalog";
import Button from "../ui/Button";
import LoadingState from "../ui/LoadingState";
import Skeleton from "../ui/Skeleton";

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
  import("./ModelViewer").catch(() => ({ default: ViewerUnavailable })),
);

type ProductGalleryProps = { model: DigitalModel };

// Imagem do anúncio ou, se o arquivo permitir, o modelo em 3D.
const ProductGallery = ({ model }: ProductGalleryProps) => {
  const [viewer, setViewer] = useState(false);
  const show3d = Boolean(model.previewAvailable) && viewer;

  return (
    <div className="flex w-full flex-col gap-4 lg:w-1/2 lg:shrink-0 xl:w-165">
      {model.previewAvailable && (
        <div
          role="group"
          aria-label="Modo de visualização"
          className="flex flex-wrap gap-2"
        >
          <Button
            size="sm"
            variant={show3d ? "secondary" : "primary"}
            aria-pressed={!show3d}
            icon={<ImageIcon size={16} aria-hidden />}
            onClick={() => setViewer(false)}
          >
            Imagem
          </Button>
          <Button
            size="sm"
            variant={show3d ? "primary" : "secondary"}
            aria-pressed={show3d}
            icon={<Rotate3d size={16} aria-hidden />}
            onClick={() => setViewer(true)}
          >
            Ver em 3D
          </Button>
        </div>
      )}

      {show3d ? (
        <Suspense
          fallback={
            <LoadingState label="Carregando visualização 3D...">
              <Skeleton className="aspect-660/540 w-full rounded-xl" />
            </LoadingState>
          }
        >
          <ModelViewer modelId={model.id} title={model.title} />
        </Suspense>
      ) : (
        <>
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
          <p className="text-xs text-ink-muted">
            Prévia ilustrativa de uma possível impressão. A compra inclui apenas
            o modelo digital.
          </p>
        </>
      )}
    </div>
  );
};

export default ProductGallery;
