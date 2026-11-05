import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createReadStream } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { env } from "../../../config/env";
import { AppError } from "../../../errors/AppError";
import { IStorageProvider, StorageFile } from "../IStorageProvider";

// Só esta pasta fica no bucket público. Todo o resto é privado.
const PUBLIC_FOLDER = "thumbnails";

export class S3StorageProvider implements IStorageProvider {
  private readonly client: S3Client;
  private readonly signingClient: S3Client;
  private readonly bucketsReady = new Map<string, Promise<void>>();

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

  private isPublicKey(fileKey: string): boolean {
    return fileKey.startsWith(`${PUBLIC_FOLDER}/`);
  }

  private bucketFor(fileKey: string): string {
    return this.isPublicKey(fileKey)
      ? env.storage.publicBucketName
      : env.storage.bucketName;
  }

  private async ensureBucket(bucket: string): Promise<void> {
    let ready = this.bucketsReady.get(bucket);

    if (!ready) {
      ready = this.prepareBucket(bucket);
      this.bucketsReady.set(bucket, ready);
    }

    try {
      await ready;
    } catch (error) {
      this.bucketsReady.delete(bucket);
      throw error;
    }
  }

  private async prepareBucket(bucket: string): Promise<void> {
    await this.createBucketIfMissing(bucket);

    if (bucket === env.storage.publicBucketName) {
      await this.applyPublicReadPolicy(bucket);
    }
  }

  private async applyPublicReadPolicy(bucket: string): Promise<void> {
    try {
      await this.client.send(
        new PutBucketPolicyCommand({
          Bucket: bucket,
          Policy: JSON.stringify({
            Version: "2012-10-17",
            Statement: [
              {
                Effect: "Allow",
                Principal: "*",
                Action: ["s3:GetObject"],
                Resource: [`arn:aws:s3:::${bucket}/${PUBLIC_FOLDER}/*`],
              },
            ],
          }),
        }),
      );
    } catch (error) {
      // Na AWS, o "Block Public Access" do bucket pode impedir a política.
      // Não derruba o upload, mas as thumbnails só abrirão depois de liberar.
      console.error(
        `Não foi possível aplicar a política pública no bucket ${bucket}.`,
        error,
      );
    }
  }

  private async createBucketIfMissing(bucket: string): Promise<void> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= 10; attempt += 1) {
      try {
        await this.client.send(new HeadBucketCommand({ Bucket: bucket }));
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
          await this.client.send(new CreateBucketCommand({ Bucket: bucket }));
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
    const bucket = this.bucketFor(fileKey);

    await this.ensureBucket(bucket);
    await this.client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: fileKey,
        Body: createReadStream(file.path),
        ContentLength: file.size,
        ContentType: file.mimetype,
        ...(this.isPublicKey(fileKey)
          ? { CacheControl: "public, max-age=31536000, immutable" }
          : { ContentDisposition: "attachment" }),
      }),
    );

    return fileKey;
  }

  public async deleteFile(fileKey: string): Promise<void> {
    const bucket = this.bucketFor(fileKey);

    await this.ensureBucket(bucket);
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: fileKey,
      }),
    );
  }

  public async getFileSize(fileKey: string): Promise<number | null> {
    const bucket = this.bucketFor(fileKey);

    await this.ensureBucket(bucket);
    try {
      const head = await this.client.send(
        new HeadObjectCommand({ Bucket: bucket, Key: fileKey }),
      );
      return head.ContentLength ?? null;
    } catch (error) {
      const status = (error as { $metadata?: { httpStatusCode?: number } })
        ?.$metadata?.httpStatusCode;
      if (status === 404) {
        return null;
      }
      throw error;
    }
  }

  public async getDownloadUrl(
    fileKey: string,
    expiresInSeconds = 900,
    downloadFileName?: string,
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

    const bucket = this.bucketFor(fileKey);

    await this.ensureBucket(bucket);
    return getSignedUrl(
      this.signingClient,
      new GetObjectCommand({
        Bucket: bucket,
        Key: fileKey,
        ...(downloadFileName
          ? {
              ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(downloadFileName)}`,
            }
          : {}),
      }),
      { expiresIn: expiresInSeconds },
    );
  }

  public getPublicUrl(fileKey: string): string {
    const publicEndpoint = env.storage.publicEndpoint ?? env.storage.endpoint;

    if (publicEndpoint) {
      return `${publicEndpoint.replace(/\/$/, "")}/${env.storage.publicBucketName}/${fileKey}`;
    }

    return `https://${env.storage.publicBucketName}.s3.${env.storage.region}.amazonaws.com/${fileKey}`;
  }
}

export const storageProvider = new S3StorageProvider();
