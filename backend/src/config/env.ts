import dotenv from "dotenv";
import path from "node:path";

dotenv.config({
  path: path.resolve(process.cwd(), "../.env"),
});

const getRequiredEnv = (name: string): string => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`A váriavel de ambiente ${name} não foi definida.`);
  }

  return value;
};

export const env = {
  port: Number(process.env.PORT) || 3333,
  jwtSecret: getRequiredEnv("JWT_SECRET"),
  database: {
    host: getRequiredEnv("DB_HOST"),
    port: Number(process.env.DB_PORT) || 5432,
    name: getRequiredEnv("POSTGRES_DB"),
    user: getRequiredEnv("POSTGRES_USER"),
    password: getRequiredEnv("POSTGRES_PASSWORD"),
  },
  storage: {
    driver: process.env.STORAGE_DRIVER || "s3",
    bucketName: process.env.S3_BUCKET_NAME || "fabrix-storage",
    region: process.env.S3_REGION || "us-east-1",
    endpoint: process.env.S3_ENDPOINT || undefined,
    publicEndpoint: process.env.S3_PUBLIC_ENDPOINT || undefined,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
    accessKeyId: process.env.S3_ACCESS_KEY_ID || "minioadmin",
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "minioadmin",
  },
};
