import dotenv from "dotenv";
import path from "node:path";

dotenv.config({
  path: path.resolve(process.cwd(), "../.env"),
});

const getRequiredEnv = (name: string): string => {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`A variável de ambiente ${name} não foi definida.`);
  }

  return value;
};

const getOptionalEnv = (name: string): string | undefined => {
  const value = process.env[name]?.trim();

  return value || undefined;
};

const getPort = (name: string, fallback: number): number => {
  const value = getOptionalEnv(name);

  if (!value) {
    return fallback;
  }

  const port = Number(value);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`A variável ${name} deve ser uma porta válida.`);
  }

  return port;
};

const getBoolean = (name: string, fallback: boolean): boolean => {
  const value = getOptionalEnv(name);

  if (!value) {
    return fallback;
  }

  if (value === "true") {
    return true;
  }

  if (value === "false") {
    return false;
  }

  throw new Error(`A variável ${name} deve ser "true" ou "false".`);
};

const getNodeEnv = (): "development" | "test" | "production" => {
  const value = getOptionalEnv("NODE_ENV") || "development";

  if (
    value !== "development" &&
    value !== "test" &&
    value !== "production"
  ) {
    throw new Error(
      'A variável NODE_ENV deve ser "development", "test" ou "production".',
    );
  }

  return value;
};

const nodeEnv = getNodeEnv();

export const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  port: getPort("PORT", getPort("API_PORT", 3333)),
  jwtSecret: getRequiredEnv("JWT_SECRET"),

  database: {
    host: getRequiredEnv("DB_HOST"),
    port: getPort("DB_PORT", 5432),
    name: getRequiredEnv("POSTGRES_DB"),
    user: getRequiredEnv("POSTGRES_USER"),
    password: getRequiredEnv("POSTGRES_PASSWORD"),
  },

  cors: {
    origins: (getOptionalEnv("CORS_ORIGINS") || "http://localhost:5173")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  },

  storage: {
    bucketName: getOptionalEnv("S3_BUCKET_NAME") || "fabrix-storage",
    region: getOptionalEnv("S3_REGION") || "us-east-1",
    endpoint: getOptionalEnv("S3_ENDPOINT"),
    publicEndpoint: getOptionalEnv("S3_PUBLIC_ENDPOINT"),
    forcePathStyle: getBoolean("S3_FORCE_PATH_STYLE", false),
    accessKeyId: getOptionalEnv("S3_ACCESS_KEY_ID") || "minioadmin",
    secretAccessKey:
      getOptionalEnv("S3_SECRET_ACCESS_KEY") || "minioadmin",
  },
};