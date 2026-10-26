import { randomUUID } from "node:crypto";
import { rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Transaction } from "sequelize";
import { Upload, UploadKind } from "../../models/Upload";
import { storageProvider } from "../../providers/StorageProvider/implementations/S3StorageProvider";
import type { DemoTone } from "./fixtures";
import { MeshAnalysis } from "../../utils/mesh/meshAccumulator";
import { MeshAnalysisService } from "../../services/meshAnalysisService";

type Point = [number, number, number];

// Caixa em STL ASCII com as medidas do modelo: abre em qualquer fatiador.
// Cada face são dois triângulos em sentido anti-horário, vistos de fora.
export const buildBoxStl = (name: string, [x, y, z]: Point): string => {
  const corners: Point[] = [
    [0, 0, 0],
    [x, 0, 0],
    [x, y, 0],
    [0, y, 0],
    [0, 0, z],
    [x, 0, z],
    [x, y, z],
    [0, y, z],
  ];
  const faces: [number, number, number, Point][] = [
    [0, 2, 1, [0, 0, -1]],
    [0, 3, 2, [0, 0, -1]],
    [4, 5, 6, [0, 0, 1]],
    [4, 6, 7, [0, 0, 1]],
    [0, 1, 5, [0, -1, 0]],
    [0, 5, 4, [0, -1, 0]],
    [1, 2, 6, [1, 0, 0]],
    [1, 6, 5, [1, 0, 0]],
    [2, 3, 7, [0, 1, 0]],
    [2, 7, 6, [0, 1, 0]],
    [3, 0, 4, [-1, 0, 0]],
    [3, 4, 7, [-1, 0, 0]],
  ];

  const facets = faces.map(([a, b, c, normal]) =>
    [
      `  facet normal ${normal.join(" ")}`,
      "    outer loop",
      ...[a, b, c].map((index) => `      vertex ${corners[index].join(" ")}`),
      "    endloop",
      "  endfacet",
    ].join("\n"),
  );

  return [`solid ${name}`, ...facets, `endsolid ${name}`].join("\n");
};

const TONES: Record<DemoTone, { base: string; light: string; ink: string }> = {
  sky: { base: "#80bde5", light: "#eaf2ff", ink: "#0b2442" },
  sand: { base: "#e8e2d7", light: "#f5f7fa", ink: "#0b2442" },
  graphite: { base: "#24272d", light: "#3a3f48", ink: "#ffffff" },
};

const escapeXml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Capa ilustrativa: degradê nas cores de produto do tema e um cubo isométrico.
export const buildThumbnailSvg = (title: string, tone: DemoTone): string => {
  const { base, light, ink } = TONES[tone];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="fundo" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${light}"/>
      <stop offset="1" stop-color="${base}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#fundo)"/>
  <g transform="translate(400 250)" fill="none" stroke="${ink}" stroke-width="10" stroke-linejoin="round" opacity="0.8">
    <path d="M0 -110 L100 -55 L100 55 L0 110 L-100 55 L-100 -55 Z"/>
    <path d="M-100 -55 L0 0 L100 -55 M0 0 L0 110"/>
  </g>
  <text x="400" y="480" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="40" font-weight="700" fill="${ink}">${escapeXml(title)}</text>
</svg>`;
};

interface DemoFile {
  ownerId: string;
  folder: "models" | "thumbnails";
  kind: UploadKind;
  originalName: string;
  contentType: string;
  content: string;
  // Modelos: mede a malha como o upload real faz (a impressão usa as medidas).
  analyze?: boolean;
}

export const uploadDemoFile = async (
  file: DemoFile,
  transaction: Transaction,
): Promise<{ fileKey: string; analysis: MeshAnalysis | null }> => {
  const extension = path.extname(file.originalName);
  const tempPath = path.join(
    tmpdir(),
    `fabrix-demo-${randomUUID()}${extension}`,
  );
  const size = Buffer.byteLength(file.content, "utf8");

  await writeFile(tempPath, file.content, "utf8");

  try {
    const analysis = file.analyze
      ? await new MeshAnalysisService().analyze(tempPath, extension)
      : null;

    const fileKey = await storageProvider.uploadFile(
      {
        path: tempPath,
        size,
        originalname: file.originalName,
        mimetype: file.contentType,
      },
      file.folder,
    );

    await Upload.create(
      {
        ownerId: file.ownerId,
        fileKey,
        kind: file.kind,
        originalName: file.originalName,
        contentType: file.contentType,
        sizeBytes: size,
        analysis,
      },
      { transaction },
    );

    return { fileKey, analysis };
  } finally {
    await rm(tempPath, { force: true });
  }
};
