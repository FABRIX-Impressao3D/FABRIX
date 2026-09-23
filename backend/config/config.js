const path = require("node:path");
const dotenv = require("dotenv");

dotenv.config({
  path: path.resolve(__dirname, "../../.env"),
});

const getRequiredEnv = (name) => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`A váriavel de ambiente ${name} não foi definida.`);
  }

  return value;
};

module.exports = {
  development: {
    username: getRequiredEnv("POSTGRES_USER"),
    password: getRequiredEnv("POSTGRES_PASSWORD"),
    database: getRequiredEnv("POSTGRES_DB"),
    host: getRequiredEnv("DB_HOST"),
    port: Number(process.env.DB_PORT) || 5432,
    dialect: "postgres",
    logging: false,
  },
};
