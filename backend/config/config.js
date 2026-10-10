const path = require("node:path");
const dotenv = require("dotenv");

dotenv.config({
  path: path.resolve(__dirname, "../../.env"),
});

const getRequiredEnv = (name) => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`A variável de ambiente ${name} não foi definida.`);
  }

  return value;
};

// Mesmas credenciais da API (src/config/env.ts). O sequelize-cli escolhe o
// bloco pelo NODE_ENV; na imagem de produção ele é "production".
const buildConfig = () => ({
  username: getRequiredEnv("POSTGRES_USER"),
  password: getRequiredEnv("POSTGRES_PASSWORD"),
  database: getRequiredEnv("POSTGRES_DB"),
  host: getRequiredEnv("DB_HOST"),
  port: Number(process.env.DB_PORT) || 5432,
  dialect: "postgres",
  logging: false,
  dialectOptions:
    process.env.DB_SSL === "true"
      ? {
          ssl: {
            require: true,
            rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false",
          },
        }
      : {},
});

module.exports = {
  development: buildConfig(),
  test: buildConfig(),
  production: buildConfig(),
};
