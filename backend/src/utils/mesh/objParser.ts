import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { MAX_TRIANGLES, MeshAccumulator, MeshTooLargeError } from "./meshAccumulator";

const MAX_VERTICES = MAX_TRIANGLES * 3;

export const parseObj = async (
  filePath: string,
  acc: MeshAccumulator,
): Promise<void> => {
  const lines = createInterface({
    input: createReadStream(filePath, { encoding: "utf8" }),
    crlfDelay: Infinity,
  });

  let coords = new Float64Array(3 * 100_000);
  let count = 0;

  const resolve = (token: string): number => {
    const raw = Number.parseInt(token.split("/")[0], 10);

    // Índices negativos contam a partir do último vértice lido.
    const index = raw < 0 ? count + raw : raw - 1;

    if (!Number.isInteger(index) || index < 0 || index >= count) {
      throw new Error("invalid_obj_index");
    }

    return index * 3;
  };

  for await (const raw of lines) {
    const line = raw.trim();

    if (line.startsWith("v ")) {
      const [, x, y, z] = line.split(/\s+/);

      if (count >= MAX_VERTICES) {
        throw new MeshTooLargeError();
      }

      if ((count + 1) * 3 > coords.length) {
        const bigger = new Float64Array(coords.length * 2);
        bigger.set(coords);
        coords = bigger;
      }

      coords[count * 3] = Number(x);
      coords[count * 3 + 1] = Number(y);
      coords[count * 3 + 2] = Number(z);
      count += 1;
    } else if (line.startsWith("f ")) {
      const tokens = line.split(/\s+/).slice(1);

      if (tokens.length < 3) {
        continue;
      }

      const first = resolve(tokens[0]);

      // Polígonos viram leque de triângulos.
      for (let index = 1; index < tokens.length - 1; index += 1) {
        const second = resolve(tokens[index]);
        const third = resolve(tokens[index + 1]);

        acc.triangle(
          coords[first],
          coords[first + 1],
          coords[first + 2],
          coords[second],
          coords[second + 1],
          coords[second + 2],
          coords[third],
          coords[third + 1],
          coords[third + 2],
        );
      }
    }
  }
};
