import { open } from "node:fs/promises";
import { inflateRaw } from "node:zlib";
import { promisify } from "node:util";

const inflate = promisify(inflateRaw);

export interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  uncompressedSize: number;
  offset: number;
}

// Leitor mínimo de ZIP (suficiente para o 3MF): lê o diretório central e
// extrai um arquivo por vez, com limite de tamanho descompactado.
export const listZip = async (filePath: string): Promise<ZipEntry[]> => {
  const handle = await open(filePath, "r");

  try {
    const { size } = await handle.stat();
    const tailSize = Math.min(size, 66_000);
    const tail = Buffer.alloc(tailSize);
    await handle.read(tail, 0, tailSize, size - tailSize);

    let eocd = -1;
    for (let index = tailSize - 22; index >= 0; index -= 1) {
      if (tail.readUInt32LE(index) === 0x06054b50) {
        eocd = index;
        break;
      }
    }

    if (eocd < 0) {
      throw new Error("invalid_zip");
    }

    const entries = tail.readUInt16LE(eocd + 10);
    const directorySize = tail.readUInt32LE(eocd + 12);
    const directoryOffset = tail.readUInt32LE(eocd + 16);

    if (directoryOffset === 0xffffffff || entries === 0xffff) {
      throw new Error("zip64_unsupported");
    }

    const directory = Buffer.alloc(directorySize);
    await handle.read(directory, 0, directorySize, directoryOffset);

    const result: ZipEntry[] = [];
    let cursor = 0;

    for (let index = 0; index < entries; index += 1) {
      if (directory.readUInt32LE(cursor) !== 0x02014b50) {
        throw new Error("invalid_zip");
      }

      const nameLength = directory.readUInt16LE(cursor + 28);
      const extraLength = directory.readUInt16LE(cursor + 30);
      const commentLength = directory.readUInt16LE(cursor + 32);

      result.push({
        name: directory.toString("utf8", cursor + 46, cursor + 46 + nameLength),
        method: directory.readUInt16LE(cursor + 10),
        compressedSize: directory.readUInt32LE(cursor + 20),
        uncompressedSize: directory.readUInt32LE(cursor + 24),
        offset: directory.readUInt32LE(cursor + 42),
      });

      cursor += 46 + nameLength + extraLength + commentLength;
    }

    return result;
  } finally {
    await handle.close();
  }
};

export const readZipEntry = async (
  filePath: string,
  entry: ZipEntry,
  maxBytes: number,
): Promise<Buffer> => {
  if (entry.uncompressedSize > maxBytes) {
    throw new Error("zip_entry_too_large");
  }

  const handle = await open(filePath, "r");

  try {
    const local = Buffer.alloc(30);
    await handle.read(local, 0, 30, entry.offset);

    if (local.readUInt32LE(0) !== 0x04034b50) {
      throw new Error("invalid_zip");
    }

    const dataOffset =
      entry.offset + 30 + local.readUInt16LE(26) + local.readUInt16LE(28);
    const data = Buffer.alloc(entry.compressedSize);
    await handle.read(data, 0, entry.compressedSize, dataOffset);

    if (entry.method === 0) {
      return data;
    }

    if (entry.method !== 8) {
      throw new Error("zip_method_unsupported");
    }

    const out = await inflate(data, { maxOutputLength: maxBytes });
    return out;
  } finally {
    await handle.close();
  }
};
