import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { env } from "../../../config/env";
import { AppError } from "../../../errors/AppError";
import {
  IStorageProvider,
  StorageFile,
} from "../IStorageProvider";

export class S3StorageProvider implements IStorageProvider {
  private readonly client: S3Client;
  private bucketReady?: Promise<void>;

  constructor() {
    this.client = new S3Client({
      region: env.storage.region,
      endpoint: env.storage.endpoint,
      forcePathStyle: env.storage.forcePathStyle,
      credentials: {
        accessKeyId: env.storage.accessKeyId,
        secretAccessKey: env.storage.secretAccessKey,
      },
    });
  }

  private async ensureBucket(): Promise<void> {
    if (!this.bucketReady) {
      this.bucketReady = this.createBucketIfMissing();
    }

    try {
      await this.bucketReady;
    } catch (error) {
      this.bucketReady = undefined;
      throw error;
    }
  }

  private async createBucketIfMissing(): Promise<void> {
    try {
      await this.client.send(
        new HeadBucketCommand({ Bucket: env.storage.bucketName }),
      );
    } catch {
      try {
        await this.client.send(
          new CreateBucketCommand({ Bucket: env.storage.bucketName }),
        );
      } catch (error) {
        throw new AppError(
          "Não foi possível preparar o bucket de armazenamento.",
          503,
        );
      }
    }
  }

  public async uploadFile(file: StorageFile, folder: string): Promise<string> {
    const extension = path.extname(file.originalname).toLowerCase();
    const fileKey = `${folder}/${randomUUID()}${extension}`;

    await this.ensureBucket();
    await this.client.send(
      new PutObjectCommand({
        Bucket: env.storage.bucketName,
        Key: fileKey,
        Body: file.buffer,
        ContentLength: file.size,
        ContentType: file.mimetype,
      }),
    );

    return fileKey;
  }

  public async deleteFile(fileKey: string): Promise<void> {
    await this.ensureBucket();
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: env.storage.bucketName,
        Key: fileKey,
      }),
    );
  }

  public async getDownloadUrl(
    fileKey: string,
    expiresInSeconds = 900,
  ): Promise<string> {
    if (!fileKey.trim()) {
      throw new AppError("Arquivo inválido.", 400);
    }

    if (
      !Number.isInteger(expiresInSeconds) ||
      expiresInSeconds < 1 ||
      expiresInSeconds > 900
    ) {
      throw new AppError("Tempo de expiração inválido.", 400);
    }

    await this.ensureBucket();
    return getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: env.storage.bucketName,
        Key: fileKey,
      }),
      { expiresIn: expiresInSeconds },
    );
  }

  public getPublicUrl(fileKey: string): string {
    if (env.storage.endpoint) {
      return `${env.storage.endpoint.replace(/\/$/, "")}/${env.storage.bucketName}/${fileKey}`;
    }

    return `https://${env.storage.bucketName}.s3.${env.storage.region}.amazonaws.com/${fileKey}`;
  }
}

export const storageProvider = new S3StorageProvider();
