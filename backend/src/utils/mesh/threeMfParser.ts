import { MeshAccumulator, MeshTooLargeError } from "./meshAccumulator";
import { listZip, readZipEntry } from "./zipReader";

const MAX_MODEL_BYTES = 400 * 1024 * 1024;

// Componentes que apontam para componentes multiplicam o trabalho sem gerar
// triângulos (8 níveis × 100 filhos = 100^8 visitas): o teto de triângulos
// não pega esse caso, então contamos as visitas.
const MAX_COMPONENT_VISITS = 100_000;

const UNIT_TO_MM: Record<string, number> = {
  micron: 0.001,
  millimeter: 1,
  centimeter: 10,
  inch: 25.4,
  foot: 304.8,
  meter: 1000,
};

type Matrix = number[]; // 12 valores do 3MF: m00 m01 m02 m10 ... m30 m31 m32

const IDENTITY: Matrix = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];

const parseMatrix = (value: string | undefined): Matrix => {
  if (!value) {
    return IDENTITY;
  }

  const numbers = value.trim().split(/\s+/).map(Number);

  return numbers.length === 12 && numbers.every(Number.isFinite)
    ? numbers
    : IDENTITY;
};

// Linhas-vetor do 3MF: [x y z 1] × matriz.
const apply = (m: Matrix, x: number, y: number, z: number): number[] => [
  x * m[0] + y * m[3] + z * m[6] + m[9],
  x * m[1] + y * m[4] + z * m[7] + m[10],
  x * m[2] + y * m[5] + z * m[8] + m[11],
];

const multiply = (a: Matrix, b: Matrix): Matrix => {
  // resultado = a depois b
  const out: Matrix = [];
  for (let row = 0; row < 4; row += 1) {
    const r = row < 3 ? [a[row * 3], a[row * 3 + 1], a[row * 3 + 2], 0] : [a[9], a[10], a[11], 1];
    for (let col = 0; col < 3; col += 1) {
      if (row === 3) {
        out[9 + col] =
          r[0] * b[col] + r[1] * b[3 + col] + r[2] * b[6 + col] + b[9 + col];
      } else {
        out[row * 3 + col] =
          r[0] * b[col] + r[1] * b[3 + col] + r[2] * b[6 + col];
      }
    }
  }
  return out;
};

const attr = (tag: string, name: string): string | undefined =>
  new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

interface ModelObject {
  vertices: number[];
  triangles: number[];
  components: { id: string; transform: Matrix }[];
}

export const parseThreeMf = async (
  filePath: string,
  acc: MeshAccumulator,
): Promise<void> => {
  const entries = await listZip(filePath);
  const entry = entries.find((item) =>
    /^3d\/[^/]*\.model$/i.test(item.name),
  );

  if (!entry) {
    throw new Error("missing_model");
  }

  const xml = (await readZipEntry(filePath, entry, MAX_MODEL_BYTES)).toString(
    "utf8",
  );

  const unit = attr(/<model\b[^>]*>/.exec(xml)?.[0] ?? "", "unit");
  const scale = UNIT_TO_MM[unit ?? "millimeter"] ?? 1;

  // Um <object> sem fechamento no fim faria o regex abaixo varrer o resto do
  // arquivo a cada abertura (custo quadrático).
  if (xml.lastIndexOf("<object") > xml.lastIndexOf("</object>")) {
    throw new Error("invalid_3mf");
  }

  const objects = new Map<string, ModelObject>();

  for (const match of xml.matchAll(/<object\b([^>]*)>([\s\S]*?)<\/object>/g)) {
    const id = attr(match[1], "id");

    if (!id) {
      continue;
    }

    const body = match[2];
    const vertices: number[] = [];
    const triangles: number[] = [];
    const components: ModelObject["components"] = [];

    for (const vertex of body.matchAll(/<vertex\b[^>]*>/g)) {
      vertices.push(
        Number(attr(vertex[0], "x")),
        Number(attr(vertex[0], "y")),
        Number(attr(vertex[0], "z")),
      );
    }
    for (const triangle of body.matchAll(/<triangle\b[^>]*>/g)) {
      triangles.push(
        Number(attr(triangle[0], "v1")),
        Number(attr(triangle[0], "v2")),
        Number(attr(triangle[0], "v3")),
      );
    }
    for (const component of body.matchAll(/<component\b[^>]*>/g)) {
      const componentId = attr(component[0], "objectid");
      if (componentId) {
        components.push({
          id: componentId,
          transform: parseMatrix(attr(component[0], "transform")),
        });
      }
    }

    objects.set(id, { vertices, triangles, components });
  }

  let visits = 0;

  const emit = (id: string, transform: Matrix, depth: number): void => {
    const object = objects.get(id);

    if (!object || depth > 8) {
      return;
    }

    visits += 1;
    if (visits > MAX_COMPONENT_VISITS) {
      throw new MeshTooLargeError();
    }

    const { vertices, triangles } = object;

    for (let index = 0; index < triangles.length; index += 3) {
      const corners: number[][] = [];

      for (let corner = 0; corner < 3; corner += 1) {
        const vertex = triangles[index + corner] * 3;

        if (!(vertex >= 0 && vertex + 2 < vertices.length)) {
          throw new Error("invalid_3mf_index");
        }

        const [x, y, z] = apply(
          transform,
          vertices[vertex],
          vertices[vertex + 1],
          vertices[vertex + 2],
        );
        corners.push([x * scale, y * scale, z * scale]);
      }

      acc.triangle(
        corners[0][0], corners[0][1], corners[0][2],
        corners[1][0], corners[1][1], corners[1][2],
        corners[2][0], corners[2][1], corners[2][2],
      );
    }

    for (const component of object.components) {
      emit(component.id, multiply(component.transform, transform), depth + 1);
    }
  };

  const items = [...xml.matchAll(/<item\b[^>]*>/g)];

  if (items.length > 0) {
    for (const item of items) {
      const id = attr(item[0], "objectid");
      if (id) {
        emit(id, parseMatrix(attr(item[0], "transform")), 0);
      }
    }
  } else {
    for (const id of objects.keys()) {
      emit(id, IDENTITY, 0);
    }
  }
};
