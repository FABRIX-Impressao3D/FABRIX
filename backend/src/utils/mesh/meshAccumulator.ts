export interface MeshWarning {
  code:
    | "not_watertight"
    | "inverted_normals"
    | "degenerate_faces"
    | "multiple_objects"
    | "tiny"
    | "huge"
    | "topology_skipped";
  message: string;
}

export interface MeshAnalysis {
  format: "stl" | "obj" | "3mf";
  triangleCount: number;
  // Caixa envolvente em mm (o formato não guarda unidade: assume-se mm).
  boundingBoxMm: { x: number; y: number; z: number };
  volumeCm3: number;
  // null quando a topologia não foi analisada (malha muito grande).
  watertight: boolean | null;
  objectCount: number | null;
  degenerateFaces: number;
  invertedNormals: boolean | null;
  warnings: MeshWarning[];
}

export const MAX_TRIANGLES = 5_000_000;
// Acima disso só caixa e volume: a topologia guardaria milhões de vértices.
export const MAX_TOPOLOGY_TRIANGLES = 1_000_000;

const TINY_MM = 5;
const HUGE_MM = 500;

export class MeshTooLargeError extends Error {}

// Recebe os triângulos em streaming, sem guardar a malha inteira.
export class MeshAccumulator {
  private triangles = 0;
  private degenerate = 0;
  private signedVolume = 0;
  private min = [Infinity, Infinity, Infinity];
  private max = [-Infinity, -Infinity, -Infinity];

  private readonly vertexIds = new Map<string, number>();
  private parent: number[] = [];
  private readonly edgeCount = new Map<number, number>();
  private readonly edgeDirection = new Map<number, number>();
  private topology = true;

  public triangle(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
  ): void {
    if (
      !Number.isFinite(ax + ay + az + bx + by + bz + cx + cy + cz)
    ) {
      return;
    }

    this.triangles += 1;

    if (this.triangles > MAX_TRIANGLES) {
      throw new MeshTooLargeError();
    }

    if (this.triangles > MAX_TOPOLOGY_TRIANGLES && this.topology) {
      this.topology = false;
      this.vertexIds.clear();
      this.edgeCount.clear();
      this.edgeDirection.clear();
      this.parent = [];
    }

    this.grow(ax, ay, az);
    this.grow(bx, by, bz);
    this.grow(cx, cy, cz);

    this.signedVolume +=
      (ax * (by * cz - bz * cy) -
        ay * (bx * cz - bz * cx) +
        az * (bx * cy - by * cx)) /
      6;

    const ux = bx - ax;
    const uy = by - ay;
    const uz = bz - az;
    const vx = cx - ax;
    const vy = cy - ay;
    const vz = cz - az;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;

    if (nx * nx + ny * ny + nz * nz < 1e-18) {
      this.degenerate += 1;
    }

    if (this.topology) {
      const a = this.vertexId(ax, ay, az);
      const b = this.vertexId(bx, by, bz);
      const c = this.vertexId(cx, cy, cz);

      this.union(a, b);
      this.union(b, c);
      this.edge(a, b);
      this.edge(b, c);
      this.edge(c, a);
    }
  }

  private grow(x: number, y: number, z: number): void {
    if (x < this.min[0]) this.min[0] = x;
    if (y < this.min[1]) this.min[1] = y;
    if (z < this.min[2]) this.min[2] = z;
    if (x > this.max[0]) this.max[0] = x;
    if (y > this.max[1]) this.max[1] = y;
    if (z > this.max[2]) this.max[2] = z;
  }

  // Vértices a menos de 1e-4 mm são o mesmo ponto.
  private vertexId(x: number, y: number, z: number): number {
    const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    let id = this.vertexIds.get(key);

    if (id === undefined) {
      id = this.parent.length;
      this.vertexIds.set(key, id);
      this.parent.push(id);
    }

    return id;
  }

  private find(node: number): number {
    let root = node;

    while (this.parent[root] !== root) {
      root = this.parent[root];
    }

    while (this.parent[node] !== root) {
      const next = this.parent[node];
      this.parent[node] = root;
      node = next;
    }

    return root;
  }

  private union(a: number, b: number): void {
    const rootA = this.find(a);
    const rootB = this.find(b);

    if (rootA !== rootB) {
      this.parent[rootA] = rootB;
    }
  }

  private edge(from: number, to: number): void {
    if (from === to) {
      return;
    }

    const low = Math.min(from, to);
    const high = Math.max(from, to);
    const key = low * 4_194_304 + high; // ids < 2^22 (3 * 1M vértices no pior caso cabe em 2^22)

    this.edgeCount.set(key, (this.edgeCount.get(key) ?? 0) + 1);
    this.edgeDirection.set(
      key,
      (this.edgeDirection.get(key) ?? 0) + (from < to ? 1 : -1),
    );
  }

  public finish(format: MeshAnalysis["format"]): MeshAnalysis {
    if (this.triangles === 0) {
      throw new Error("empty_mesh");
    }

    const size = {
      x: round(this.max[0] - this.min[0]),
      y: round(this.max[1] - this.min[1]),
      z: round(this.max[2] - this.min[2]),
    };

    let watertight: boolean | null = null;
    let invertedNormals: boolean | null = null;
    let objectCount: number | null = null;

    if (this.topology) {
      let closed = true;
      let consistent = true;

      for (const [key, count] of this.edgeCount) {
        if (count !== 2) {
          closed = false;
        } else if (this.edgeDirection.get(key) !== 0) {
          consistent = false;
        }
      }

      watertight = closed && consistent;
      invertedNormals = closed && consistent && this.signedVolume < 0;

      const roots = new Set<number>();
      for (let id = 0; id < this.parent.length; id += 1) {
        roots.add(this.find(id));
      }
      objectCount = roots.size;
    }

    const warnings: MeshWarning[] = [];

    if (!this.topology) {
      warnings.push({
        code: "topology_skipped",
        message:
          "Arquivo muito detalhado: a verificação da malha foi ignorada, mas dimensões e volume foram calculados.",
      });
    }
    if (watertight === false) {
      warnings.push({
        code: "not_watertight",
        message:
          "A malha tem buracos ou arestas soltas e pode falhar no fatiamento.",
      });
    }
    if (invertedNormals) {
      warnings.push({
        code: "inverted_normals",
        message: "As faces parecem estar invertidas (normais para dentro).",
      });
    }
    if (this.degenerate > 0) {
      warnings.push({
        code: "degenerate_faces",
        message: `${this.degenerate} face(s) sem área foram encontradas.`,
      });
    }
    if (objectCount !== null && objectCount > 1) {
      warnings.push({
        code: "multiple_objects",
        message: `O arquivo tem ${objectCount} partes separadas.`,
      });
    }

    const largest = Math.max(size.x, size.y, size.z);
    if (largest < TINY_MM) {
      warnings.push({
        code: "tiny",
        message:
          "O modelo é muito pequeno (menos de 5 mm). Confira se a unidade do arquivo é milímetro.",
      });
    }
    if (largest > HUGE_MM) {
      warnings.push({
        code: "huge",
        message:
          "O modelo é muito grande (mais de 500 mm). Confira se a unidade do arquivo é milímetro.",
      });
    }

    return {
      format,
      triangleCount: this.triangles,
      boundingBoxMm: size,
      // mm³ → cm³
      volumeCm3: round(Math.abs(this.signedVolume) / 1000, 3),
      watertight,
      objectCount,
      degenerateFaces: this.degenerate,
      invertedNormals,
      warnings,
    };
  }
}

const round = (value: number, digits = 2): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};
