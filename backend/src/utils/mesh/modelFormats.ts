// Formatos de malha que o servidor analisa e o visualizador 3D abre (o .zip
// é aceito no upload, mas fica sem análise e sem visualização).
export const MESH_FORMATS = ["stl", "obj", "3mf"] as const;
export type MeshFormat = (typeof MESH_FORMATS)[number];

// Extensão do arquivo, em minúsculas e sem o ponto.
export const getFileFormat = (fileKey: string): string | null => {
  const name = fileKey.slice(fileKey.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");

  return dot === -1 ? null : name.slice(dot + 1).toLowerCase();
};

export const isMeshFormat = (value: string | null): value is MeshFormat =>
  MESH_FORMATS.includes(value as MeshFormat);
