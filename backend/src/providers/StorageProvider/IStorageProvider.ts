export interface StorageFile {
  // Caminho do arquivo temporário em disco.
  path: string;
  mimetype: string;
  originalname: string;
  size: number;
}

export interface IStorageProvider {
  uploadFile(file: StorageFile, folder: string): Promise<string>;
  deleteFile(fileKey: string): Promise<void>;
  // Tamanho em bytes, ou null quando o arquivo não existe.
  getFileSize(fileKey: string): Promise<number | null>;
  getDownloadUrl(
    fileKey: string,
    expiresInSeconds?: number,
    downloadFileName?: string,
  ): Promise<string>;
  getPublicUrl(fileKey: string): string;
}
