export interface StorageFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

export interface IStorageProvider {
  uploadFile(file: StorageFile, folder: string): Promise<string>;
  deleteFile(fileKey: string): Promise<void>;
  getDownloadUrl(fileKey: string, expiresInSeconds?: number): Promise<string>;
  getPublicUrl(fileKey: string): string;
}
