import { initializeSocketServer } from "./realtime/socketServer";
import { createServer } from "node:http";
import { sequelize } from "./config/database";
import { env } from "./config/env";
import { app } from "./app";
import "./models";

const startServer = async () => {
  try {
    await sequelize.authenticate();

    console.log("Conexão com PostgreSQL estabelecida com sucesso.");

    const httpServer = createServer(app);

    initializeSocketServer(httpServer);

    httpServer.listen(env.port, () => {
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