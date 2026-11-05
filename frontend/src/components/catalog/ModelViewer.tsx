import { Box, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  Box3,
  DirectionalLight,
  GridHelper,
  Group,
  HemisphereLight,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { ThreeMFLoader } from "three/addons/loaders/3MFLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { getErrorMessage } from "../../lib/api";
import { getModelPreview } from "../../services/catalogService";
import type { ModelPreview } from "../../types/catalog";
import LoadingState from "../ui/LoadingState";
import Skeleton from "../ui/Skeleton";

// Mesmas cores dos tokens action e line (index.css).
const MODEL_COLOR = "#1769e0";
const GRID_COLOR = "#dce3ec";

type Dimensions = { x: number; y: number; z: number };

type ModelViewerProps = { modelId: string; title: string };

// O three.js atual só roda em WebGL 2: com WebGL 1 o renderer lança erro.
const hasWebGL = (): boolean => {
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2");
    // O navegador limita contextos abertos: devolve o de teste na hora.
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
};

const parseModel = (
  format: ModelPreview["format"],
  buffer: ArrayBuffer,
): Object3D => {
  if (format === "stl") return new Mesh(new STLLoader().parse(buffer));
  if (format === "obj") {
    return new OBJLoader().parse(new TextDecoder().decode(buffer));
  }
  return new ThreeMFLoader().parse(buffer);
};

const disposeMaterial = (material: Material | Material[]) => {
  for (const item of Array.isArray(material) ? material : [material]) {
    item.dispose();
  }
};

// Libera a memória de GPU: sem isso cada troca de produto vaza geometria.
const disposeObject = (object: Object3D) => {
  object.traverse((child) => {
    if (child instanceof Mesh) {
      child.geometry.dispose();
      disposeMaterial(child.material);
    }
  });
};

const formatMm = (value: number) =>
  value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

const ModelViewer = ({ modelId, title }: ModelViewerProps) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const resetRef = useRef<(() => void) | null>(null);

  const [supported] = useState(hasWebGL);
  const [rendererFailed, setRendererFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<Dimensions | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !supported) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      // O teste passou, mas o contexto falhou (limite de contextos, GPU
      // bloqueada): mostra o aviso no quadro em vez de derrubar a página.
      queueMicrotask(() => setRendererFailed(true));
      return;
    }

    const controller = new AbortController();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.className = "block size-full";
    mount.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(40, 1, 0.1, 1000);
    scene.add(camera);
    scene.add(new HemisphereLight("#ffffff", "#b8c6d9", 2));

    // Presa à câmera: o lado que a pessoa olha está sempre iluminado.
    const light = new DirectionalLight("#ffffff", 2.2);
    light.position.set(1, 1, 2);
    camera.add(light);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    // Gira sozinho até a primeira interação, salvo com movimento reduzido.
    controls.autoRotate = !window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    controls.autoRotateSpeed = 1.5;
    const stopAutoRotate = () => {
      controls.autoRotate = false;
    };
    controls.addEventListener("start", stopAutoRotate);

    const resize = () => {
      const { clientWidth: width, clientHeight: height } = mount;
      if (!width || !height) return;

      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    renderer.setAnimationLoop(() => {
      controls.update();
      renderer.render(scene, camera);
    });

    const load = async () => {
      const preview = await getModelPreview(modelId, controller.signal);
      // URL assinada do bucket: sem cookies nem token, só o arquivo.
      const response = await fetch(preview.url, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      return {
        format: preview.format,
        object: parseModel(preview.format, await response.arrayBuffer()),
      };
    };

    load()
      .then(({ format, object }) => {
        if (controller.signal.aborted) {
          disposeObject(object);
          return;
        }

        // Um material só para todos os formatos: o 3MF pode vir sem cor.
        const material = new MeshStandardMaterial({
          color: MODEL_COLOR,
          roughness: 0.55,
          metalness: 0.05,
        });
        object.traverse((child) => {
          if (!(child instanceof Mesh)) return;

          disposeMaterial(child.material);
          child.material = material;
          if (!child.geometry.getAttribute("normal")) {
            child.geometry.computeVertexNormals();
          }
        });

        // STL e 3MF usam Z para cima; o three.js usa Y.
        if (format !== "obj") object.rotation.x = -Math.PI / 2;
        object.updateMatrixWorld(true);

        const box = new Box3().setFromObject(object);
        const size = box.getSize(new Vector3());
        object.position.sub(box.getCenter(new Vector3()));

        const pivot = new Group();
        pivot.add(object);
        scene.add(pivot);

        const grid = new GridHelper(
          Math.max(size.x, size.z) * 2.5,
          10,
          GRID_COLOR,
          GRID_COLOR,
        );
        grid.position.y = -size.y / 2;
        scene.add(grid);

        // Enquadra pela esfera que envolve o modelo, com uma folga.
        const radius = Math.max(size.length() / 2, 0.001);
        const fov = (camera.fov * Math.PI) / 180;
        const distance = (radius / Math.sin(fov / 2)) * 1.15;
        camera.position.copy(
          new Vector3(1, 0.75, 1.25).normalize().multiplyScalar(distance),
        );
        camera.near = distance / 100;
        camera.far = distance * 100;
        camera.updateProjectionMatrix();

        controls.target.set(0, 0, 0);
        controls.minDistance = radius * 0.6;
        controls.maxDistance = distance * 4;
        controls.update();
        controls.saveState();
        resetRef.current = () => controls.reset();

        // Medidas na orientação de impressão: largura, profundidade e altura.
        setDimensions({ x: size.x, y: size.z, z: size.y });
        setReady(true);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          getErrorMessage(err, "Não foi possível carregar a visualização 3D."),
        );
      });

    return () => {
      controller.abort();
      resetRef.current = null;
      observer.disconnect();
      renderer.setAnimationLoop(null);
      controls.removeEventListener("start", stopAutoRotate);
      controls.dispose();
      scene.traverse((child) => {
        if (child instanceof GridHelper) child.dispose();
      });
      disposeObject(scene);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [modelId, supported]);

  const failure =
    supported && !rendererFailed
      ? error
      : "Seu navegador não permite a visualização 3D. Veja a imagem do modelo.";

  return (
    <div className="relative aspect-660/540 overflow-hidden rounded-xl bg-blue-soft">
      <div
        ref={mountRef}
        role="img"
        aria-label={`Visualização 3D de ${title}`}
        className="size-full cursor-grab active:cursor-grabbing"
      />

      {!ready && !failure && (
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
            {failure}
          </p>
        </div>
      )}

      {ready && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between gap-3">
          {dimensions && (
            <p className="rounded-lg bg-card/90 px-3 py-1.5 text-xs font-semibold text-ink">
              {formatMm(dimensions.x)} × {formatMm(dimensions.y)} ×{" "}
              {formatMm(dimensions.z)} mm
            </p>
          )}
          <button
            type="button"
            onClick={() => resetRef.current?.()}
            aria-label="Voltar à posição inicial"
            title="Voltar à posição inicial"
            className="pointer-events-auto ml-auto flex size-10 shrink-0 items-center justify-center rounded-lg border border-line bg-card text-navy hover:bg-page"
          >
            <RotateCcw size={18} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
};

export default ModelViewer;
