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
};
