import { initializeSocketServer } from "./realtime/socketServer";
import { createServer } from "node:http";
import { sequelize } from "./config/database";
import { env } from "./config/env";
import { app } from "./app";
import "./models";
import { OrderService } from "./services/orderService";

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

      const orderService = new OrderService();

      const expirePendingOrders = async () => {
        try {
          const canceled = await orderService.expirePendingOrders(
            env.orderPendingTtlMinutes,
          );

          if (canceled > 0) {
            console.log(
              JSON.stringify({
                timestamp: new Date().toISOString(),
                level: "info",
                event: "pending_orders_expired",
                canceled,
              }),
            );
          }
        } catch (error) {
          console.error("Falha ao expirar pedidos pendentes:", error);
        }
      };

      void expirePendingOrders();
      setInterval(() => void expirePendingOrders(), 5 * 60 * 1000).unref();
    });
  } catch (error) {
    console.error("Não foi possível conectar ao banco de dados:", error);
    process.exit(1);
  }
};

void startServer();
