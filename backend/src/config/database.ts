import { Sequelize } from "sequelize";
import { env } from "./env";

export const sequelize = new Sequelize({
  dialect: "postgres",
  host: env.database.host,
  port: env.database.port,
  database: env.database.name,
  username: env.database.user,
  password: env.database.password,
  logging: false,
  pool: {
    max: env.database.poolMax,
    min: 0,
    // Quanto esperar por uma conexão livre antes de falhar a requisição.
    acquire: 30_000,
    // Conexões ociosas são devolvidas ao banco depois desse tempo.
    idle: 10_000,
  },
  dialectOptions: env.database.ssl
    ? {
        ssl: {
          require: true,
          rejectUnauthorized: env.database.sslRejectUnauthorized,
        },
      }
    : {},
});
