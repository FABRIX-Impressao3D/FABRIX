import { sequelize } from "./config/database";
import { env } from "./config/env";
import express from "express";

const app = express();
const port = Number(process.env.PORT) || 3333;

app.get("/health", (req, res) => {
  return res.status(200).json({
    status: "ok",
    message: "FABRIX API está rodando",
  });
});

const startServer = async () => {
  try {
    await sequelize.authenticate();

    console.log("Conexão com PostgreSQL estabelecida com sucesso.");

    app.listen(port, () => {
      console.log(
        `A API do FABRIX está rodando em http://localhost:${env.port}`,
      );
    });
  } catch (error) {
    console.error("Não foi possível conectar ao banco de dados:", error);
    process.exit(1);
  }
};

void startServer();
