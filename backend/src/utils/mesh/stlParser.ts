import { createReadStream } from "node:fs";
import { open, stat } from "node:fs/promises";
import { createInterface } from "node:readline";
import { MeshAccumulator } from "./meshAccumulator";

const isBinaryStl = async (filePath: string): Promise<boolean> => {
  const { size } = await stat(filePath);

  if (size < 84) {
    return false;
  }

  const handle = await open(filePath, "r");

  try {
    const header = Buffer.alloc(84);
    await handle.read(header, 0, 84, 0);

    return size === 84 + header.readUInt32LE(80) * 50;
  } finally {
    await handle.close();
  }
};

const parseBinary = async (
  filePath: string,
  acc: MeshAccumulator,
): Promise<void> => {
  const handle = await open(filePath, "r");

  try {
    const header = Buffer.alloc(84);
    await handle.read(header, 0, 84, 0);
    const total = header.readUInt32LE(80);

    const chunkTriangles = 20_000;
    const chunk = Buffer.alloc(chunkTriangles * 50);
    let done = 0;

    while (done < total) {
      const count = Math.min(chunkTriangles, total - done);
      const { bytesRead } = await handle.read(
        chunk,
        0,
        count * 50,
        84 + done * 50,
      );

      if (bytesRead < count * 50) {
        throw new Error("truncated_stl");
      }

      for (let index = 0; index < count; index += 1) {
        const o = index * 50 + 12; // pula a normal
        acc.triangle(
          chunk.readFloatLE(o),
          chunk.readFloatLE(o + 4),
          chunk.readFloatLE(o + 8),
          chunk.readFloatLE(o + 12),
          chunk.readFloatLE(o + 16),
          chunk.readFloatLE(o + 20),
          chunk.readFloatLE(o + 24),
          chunk.readFloatLE(o + 28),
          chunk.readFloatLE(o + 32),
        );
      }

      done += count;
    }
  } finally {
    await handle.close();
  }
};

const parseAscii = async (
  filePath: string,
  acc: MeshAccumulator,
): Promise<void> => {
  const lines = createInterface({
    input: createReadStream(filePath, { encoding: "utf8" }),
    crlfDelay: Infinity,
  });

  const points: number[] = [];

  for await (const raw of lines) {
    const line = raw.trim();

    if (!line.startsWith("vertex")) {
      continue;
    }

    const [, x, y, z] = line.split(/\s+/);
    points.push(Number(x), Number(y), Number(z));

    if (points.length === 9) {
      acc.triangle(
        points[0],
        points[1],
        points[2],
        points[3],
        points[4],
        points[5],
        points[6],
        points[7],
        points[8],
      );
      points.length = 0;
    }
  }
};

export const parseStl = async (
  filePath: string,
  acc: MeshAccumulator,
): Promise<void> =>
  (await isBinaryStl(filePath))
    ? parseBinary(filePath, acc)
    : parseAscii(filePath, acc);
