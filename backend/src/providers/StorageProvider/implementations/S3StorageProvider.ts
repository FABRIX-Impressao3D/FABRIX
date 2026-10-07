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
import { IStorageProvider, StorageFile } from "../IStorageProvider";

export class S3StorageProvider implements IStorageProvider {
  private readonly client: S3Client;
  private readonly signingClient: S3Client;
  private bucketReady?: Promise<void>;

  constructor() {
    const clientOptions = {
      region: env.storage.region,
      forcePathStyle: env.storage.forcePathStyle,
      credentials: {
        accessKeyId: env.storage.accessKeyId,
        secretAccessKey: env.storage.secretAccessKey,
      },
    };

    this.client = new S3Client({
      ...clientOptions,
      endpoint: env.storage.endpoint,
    });
    this.signingClient = env.storage.publicEndpoint
      ? new S3Client({
          ...clientOptions,
          endpoint: env.storage.publicEndpoint,
        })
      : this.client;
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
    let lastError: unknown;

    for (let attempt = 1; attempt <= 10; attempt += 1) {
      try {
        await this.client.send(
          new HeadBucketCommand({ Bucket: env.storage.bucketName }),
        );
        return;
      } catch (error) {
        lastError = error;

        if (!this.isBucketMissingError(error)) {
          if (attempt < 10) {
            await this.wait(500);
            continue;
          }

          throw new AppError(
            "Não foi possível conectar ao armazenamento.",
            503,
          );
        }

        try {
          await this.client.send(
            new CreateBucketCommand({ Bucket: env.storage.bucketName }),
          );
          return;
        } catch (createError) {
          if (this.isBucketAlreadyOwnedError(createError)) {
            return;
          }

          lastError = createError;
          if (attempt < 10) {
            await this.wait(500);
            continue;
          }
        }
      }
    }

    console.error("Falha ao preparar o bucket de armazenamento.", lastError);
    throw new AppError(
      "Não foi possível preparar o bucket de armazenamento.",
      503,
    );
  }

  private isBucketMissingError(error: unknown): boolean {
    if (!error || typeof error !== "object") {
      return false;
    }

    const candidate = error as {
      name?: string;
      Code?: string;
      $metadata?: { httpStatusCode?: number };
    };

    return (
      candidate.$metadata?.httpStatusCode === 404 ||
      candidate.name === "NotFound" ||
      candidate.name === "NoSuchBucket" ||
      candidate.Code === "NoSuchBucket"
    );
  }

  private isBucketAlreadyOwnedError(error: unknown): boolean {
    if (!error || typeof error !== "object") {
      return false;
    }

    const candidate = error as { name?: string; Code?: string };
    return (
      candidate.name === "BucketAlreadyOwnedByYou" ||
      candidate.Code === "BucketAlreadyOwnedByYou"
    );
  }

  private wait(milliseconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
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
      this.signingClient,
      new GetObjectCommand({
        Bucket: env.storage.bucketName,
        Key: fileKey,
      }),
      { expiresIn: expiresInSeconds },
    );
  }

  public getPublicUrl(fileKey: string): string {
    const publicEndpoint = env.storage.publicEndpoint ?? env.storage.endpoint;

    if (publicEndpoint) {
      return `${publicEndpoint.replace(/\/$/, "")}/${env.storage.bucketName}/${fileKey}`;
    }

    return `https://${env.storage.bucketName}.s3.${env.storage.region}.amazonaws.com/${fileKey}`;
  }
}

export const storageProvider = new S3StorageProvider();
