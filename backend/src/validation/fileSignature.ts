import { open, stat } from "node:fs/promises";

const CONTENT_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".zip": "application/zip",
  ".pdf": "application/pdf",
};

// Tipo definido pelo servidor, nunca o que o cliente declarou.
export const getContentType = (extension: string): string =>
  CONTENT_TYPES[extension] ?? "application/octet-stream";

const HEAD_SIZE = 4096;

const readHead = async (filePath: string): Promise<Buffer> => {
  const handle = await open(filePath, "r");

  try {
    const buffer = Buffer.alloc(HEAD_SIZE);
    const { bytesRead } = await handle.read(buffer, 0, HEAD_SIZE, 0);

    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
};

const startsWith = (head: Buffer, bytes: number[]): boolean =>
  head.length >= bytes.length &&
  bytes.every((byte, index) => head[index] === byte);

const isStl = async (filePath: string, head: Buffer): Promise<boolean> => {
  // STL binário: 80 bytes de cabeçalho + contador + 50 bytes por triângulo.
  const { size } = await stat(filePath);

  if (size >= 84 && head.length >= 84) {
    const triangles = head.readUInt32LE(80);

    if (size === 84 + triangles * 50) {
      return true;
    }
  }

  // STL ASCII: começa com "solid" e é texto puro.
  return head.toString("ascii", 0, 5) === "solid" && !head.includes(0);
};

const OBJ_KEYWORDS = new Set([
  "v",
  "vt",
  "vn",
  "vp",
  "f",
  "l",
  "p",
  "o",
  "g",
  "s",
  "usemtl",
  "mtllib",
  "mg",
]);

const isObj = (head: Buffer): boolean => {
  if (head.includes(0)) {
    return false;
  }

  const lines = head.toString("utf8").split(/\r?\n/);

  // A última linha pode estar cortada pelo limite de leitura.
  if (head.length === HEAD_SIZE) {
    lines.pop();
  }

  let hasVertex = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const keyword = line.split(/\s+/)[0];

    if (!OBJ_KEYWORDS.has(keyword)) {
      return false;
    }

    if (keyword === "v") {
      hasVertex = true;
    }
  }

  return hasVertex;
};

export const hasValidSignature = async (
  filePath: string,
  extension: string,
): Promise<boolean> => {
  const head = await readHead(filePath);

  switch (extension) {
    case ".png":
      return startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case ".jpg":
    case ".jpeg":
      return startsWith(head, [0xff, 0xd8, 0xff]);
    case ".webp":
      return (
        head.length >= 12 &&
        head.toString("ascii", 0, 4) === "RIFF" &&
        head.toString("ascii", 8, 12) === "WEBP"
      );
    case ".pdf":
      return startsWith(head, [0x25, 0x50, 0x44, 0x46, 0x2d]); // "%PDF-"
    case ".zip":
    case ".3mf":
      return startsWith(head, [0x50, 0x4b, 0x03, 0x04]);
    case ".stl":
      return isStl(filePath, head);
    case ".obj":
      return isObj(head);
    default:
      return false;
  }
};
