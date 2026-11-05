import { Box, RefreshCw, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getErrorMessage } from "../../lib/api";
import { formatSizeMm } from "../../lib/printOptions";
import {
  fetchModelFile,
  getModelPreview,
} from "../../services/catalogService";
import type { ModelPreview } from "../../types/catalog";
import Button from "../ui/Button";
import LoadingState from "../ui/LoadingState";
import Skeleton from "../ui/Skeleton";
import {
  createViewer,
  disposeObject,
  EmptyModelError,
  hasWebGL2,
  parseModel,
  WebGLUnavailableError,
  type Viewer,
} from "./viewerScene";

const UNSUPPORTED =
  "Seu navegador não permite a visualização 3D. Veja a imagem do modelo.";
const LOAD_FAILED = "Não foi possível carregar a visualização 3D.";

type ModelViewerProps = { modelId: string; title: string };

// O resultado guarda a tentativa a que pertence: "Tentar novamente" volta a
// carregar só trocando a tentativa, sem zerar estado dentro do efeito.
type ViewerResult =
  | {
      attempt: number;
      status: "ready";
      dimensions: ModelPreview["dimensionsMm"];
    }
  | { attempt: number; status: "error"; message: string; retry: boolean };

const describeError = (err: unknown) => {
  if (err instanceof WebGLUnavailableError) {
    return { message: UNSUPPORTED, retry: false };
  }
  if (err instanceof EmptyModelError) {
    return { message: LOAD_FAILED, retry: false };
  }
  return { message: getErrorMessage(err, LOAD_FAILED), retry: true };
};

const ModelViewer = ({ modelId, title }: ModelViewerProps) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer | null>(null);

  const [supported] = useState(hasWebGL2);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<ViewerResult | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !supported) return;

    const controller = new AbortController();

    // A cena só nasce depois do download: uma falha em qualquer etapa (rede,
    // arquivo, WebGL) cai no mesmo catch e aparece dentro do quadro.
    const load = async () => {
      const preview = await getModelPreview(modelId, controller.signal);
      const buffer = await fetchModelFile(preview.url, controller.signal);
      const object = parseModel(preview.format, buffer);

      if (controller.signal.aborted) {
        disposeObject(object);
        return null;
      }

      const viewer = createViewer(mount);
      try {
        viewer.show(object);
      } catch (err) {
        // Sem modelo para mostrar, a cena não fica girando atrás do aviso.
        viewer.dispose();
        throw err;
      }
      viewerRef.current = viewer;

      return preview.dimensionsMm;
    };

    load()
      .then((dimensions) => {
        if (controller.signal.aborted) return;
        setResult({ attempt, status: "ready", dimensions });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setResult({ attempt, status: "error", ...describeError(err) });
      });

    return () => {
      controller.abort();
      viewerRef.current?.dispose();
      viewerRef.current = null;
    };
  }, [modelId, supported, attempt]);

  const current = result?.attempt === attempt ? result : null;
  const failure: { message: string; retry: boolean } | null = !supported
    ? { message: UNSUPPORTED, retry: false }
    : current?.status === "error"
      ? current
      : null;
  const ready = current?.status === "ready" ? current : null;

  return (
    <>
      <div className="relative aspect-660/540 overflow-hidden rounded-xl bg-blue-soft">
        <div
          ref={mountRef}
          role="img"
          aria-label={`Visualização 3D de ${title}`}
          className="size-full cursor-grab active:cursor-grabbing"
        />

        {!current && !failure && (
          <LoadingState
            label="Carregando visualização 3D..."
            className="absolute inset-0"
          >
            <Skeleton className="size-full rounded-none" />
          </LoadingState>
        )}

        {failure && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
            <Box size={64} className="text-action/40" aria-hidden />
            <p
              role="alert"
              className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
            >
              {failure.message}
            </p>
            {failure.retry && (
              <Button
                variant="secondary"
                size="sm"
                icon={<RefreshCw size={16} aria-hidden />}
                onClick={() => setAttempt((value) => value + 1)}
              >
                Tentar novamente
              </Button>
            )}
          </div>
        )}

        {ready && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between gap-3">
            {ready.dimensions && (
              <p className="rounded-lg bg-card/90 px-3 py-1.5 text-xs font-semibold text-ink">
                {formatSizeMm(ready.dimensions)}
              </p>
            )}
            <button
              type="button"
              onClick={() => viewerRef.current?.reset()}
              aria-label="Voltar à posição inicial"
              title="Voltar à posição inicial"
              className="pointer-events-auto ml-auto flex size-10 shrink-0 items-center justify-center rounded-lg border border-line bg-card text-navy hover:bg-page"
            >
              <RotateCcw size={18} aria-hidden />
            </button>
          </div>
        )}
      </div>

      {ready && (
        <p className="text-xs text-ink-muted">
          Este é o arquivo que você recebe na compra. Arraste para girar e use a
          roda do mouse ou dois dedos para aproximar.
        </p>
      )}
    </>
  );
};

export default ModelViewer;
