import {
  Box3,
  DirectionalLight,
  GridHelper,
  Group,
  HemisphereLight,
  Line,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  Points,
  Scene,
  Texture,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { ThreeMFLoader } from "three/addons/loaders/3MFLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import type { ModelPreview } from "../../types/catalog";

// O navegador não consegue criar o contexto WebGL: a página mostra a imagem.
export class WebGLUnavailableError extends Error {}

// Arquivo sem nenhuma geometria aproveitável (vazio ou corrompido).
export class EmptyModelError extends Error {}

export type Viewer = {
  show: (object: Object3D) => void;
  reset: () => void;
  dispose: () => void;
};

// O three.js atual só roda em WebGL 2: com WebGL 1 o renderer lança erro.
export const hasWebGL2 = (): boolean => {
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

export const parseModel = (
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
    // O 3MF pode trazer texturas, que ficam na GPU até o dispose.
    for (const value of Object.values(item)) {
      if (value instanceof Texture) value.dispose();
    }
    item.dispose();
  }
};

// Libera a memória de GPU: sem isso cada troca de produto vaza geometria.
// Line cobre também as linhas do OBJ e a grade (GridHelper).
export const disposeObject = (object: Object3D) => {
  object.traverse((child) => {
    if (
      child instanceof Mesh ||
      child instanceof Line ||
      child instanceof Points
    ) {
      child.geometry.dispose();
      disposeMaterial(child.material);
    }
  });
};

// Cores do tema (index.css), lidas na hora: se o token mudar, o 3D acompanha.
const readToken = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
  fallback;

// Monta renderer, cena, luzes e controles dentro de `mount`.
export const createViewer = (mount: HTMLElement): Viewer => {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    // O teste passou, mas o contexto falhou (limite de contextos, GPU
    // bloqueada).
    throw new WebGLUnavailableError();
  }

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
  // O OrbitControls trava todo toque no canvas; com pan-y o arrasto vertical
  // volta a rolar a página no celular e o horizontal gira o modelo.
  renderer.domElement.style.touchAction = "pan-y";
  // Gira sozinho até a primeira interação, salvo com movimento reduzido.
  controls.autoRotate = !window.matchMedia("(prefers-reduced-motion: reduce)")
    .matches;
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

  const show = (object: Object3D) => {
    // Um material só para todos os formatos: o 3MF pode vir sem cor.
    const material = new MeshStandardMaterial({
      color: readToken("--color-action", "#1769e0"),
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

    // Os arquivos de impressão usam Z para cima (é assim que o servidor mede
    // a altura); o three.js usa Y.
    object.rotation.x = -Math.PI / 2;
    object.updateMatrixWorld(true);

    const box = new Box3().setFromObject(object);
    const size = box.getSize(new Vector3());
    if (box.isEmpty() || !Number.isFinite(size.length())) {
      disposeObject(object);
      material.dispose();
      throw new EmptyModelError();
    }
    object.position.sub(box.getCenter(new Vector3()));

    const pivot = new Group();
    pivot.add(object);
    scene.add(pivot);

    const gridColor = readToken("--color-line", "#dce3ec");
    const grid = new GridHelper(
      Math.max(size.x, size.z) * 2.5,
      10,
      gridColor,
      gridColor,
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
  };

  const dispose = () => {
    observer.disconnect();
    renderer.setAnimationLoop(null);
    controls.removeEventListener("start", stopAutoRotate);
    controls.dispose();
    disposeObject(scene);
    // Sem isso o contexto só sai com o GC, e o Chrome limita os abertos.
    renderer.forceContextLoss();
    renderer.dispose();
    renderer.domElement.remove();
  };

  return { show, reset: () => controls.reset(), dispose };
};
