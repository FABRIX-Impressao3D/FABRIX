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
  getDownloadUrl(
    fileKey: string,
    expiresInSeconds?: number,
    downloadFileName?: string,
  ): Promise<string>;
  getPublicUrl(fileKey: string): string;
}
