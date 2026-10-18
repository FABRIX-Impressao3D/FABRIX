export type PrintModel = {
  id: string;
  title: string;
  thumbnailUrl: string | null;
};

// De onde vem o arquivo a imprimir.
export type PrintSource =
  | { kind: "model"; model: PrintModel }
  | { kind: "upload"; fileKey: string; fileName: string; sizeBytes: number };
