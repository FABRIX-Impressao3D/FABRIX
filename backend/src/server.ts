import { closeSocketServer, initializeSocketServer } from "./realtime/socketServer";
import { createServer } from "node:http";
import { sequelize } from "./config/database";
import { env } from "./config/env";
import { app } from "./app";
import "./models";
import { OrderService } from "./services/orderService";

// Tempo máximo para terminar requisições em andamento antes de forçar a saída.
const SHUTDOWN_TIMEOUT_MS = 15_000;

const log = (
  level: "info" | "error",
  event: string,
  details: Record<string, unknown> = {},
) => {
  const line = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    event,
    ...details,
  });

  if (level === "error") {
    console.error(line);
  } else {
    console.log(line);
  }
};

const startServer = async () => {
  try {
    await sequelize.authenticate();

    console.log("Conexão com PostgreSQL estabelecida com sucesso.");
  } catch (error) {
    console.error("Não foi possível conectar ao banco de dados:", error);
    process.exit(1);
  }

  const httpServer = createServer(app);

  // Acima do timeout de ociosidade de balanceadores comuns (ALB/nginx: 60s),
  // para o proxy nunca reutilizar uma conexão que a API já fechou.
  httpServer.keepAliveTimeout = 65_000;
  httpServer.headersTimeout = 66_000;

  initializeSocketServer(httpServer);

  const orderService = new OrderService();

  const expirePendingOrders = async () => {
    try {
      const canceled = await orderService.expirePendingOrders(
        env.orderPendingTtlMinutes,
      );

      if (canceled > 0) {
        log("info", "pending_orders_expired", { canceled });
      }
    } catch (error) {
      console.error("Falha ao expirar pedidos pendentes:", error);
    }
  };

  let expirationTimer: NodeJS.Timeout | undefined;

  httpServer.listen(env.port, () => {
    console.log(`A API do FABRIX está rodando em http://localhost:${env.port}`);

    void expirePendingOrders();
    expirationTimer = setInterval(() => void expirePendingOrders(), 5 * 60 * 1000);
    expirationTimer.unref();
  });

  let shuttingDown = false;

  // Desligamento ordenado: para de aceitar conexões, deixa terminar o que está
  // em andamento, fecha o Socket.IO e devolve as conexões ao banco.
  const shutdown = async (reason: string, exitCode: number) => {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;
    log("info", "shutdown_started", { reason });

    const forceExit = setTimeout(() => {
      log("error", "shutdown_forced", { timeoutMs: SHUTDOWN_TIMEOUT_MS });
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExit.unref();

    try {
      if (expirationTimer) {
        clearInterval(expirationTimer);
      }

      httpServer.closeIdleConnections();
      await closeSocketServer();

      // O io.close() já fecha o servidor HTTP; se ainda estiver aberto, fecha.
      if (httpServer.listening) {
        await new Promise<void>((resolve) => {
          httpServer.close(() => resolve());
        });
      }

      await sequelize.close();

      log("info", "shutdown_completed", { reason });
      process.exit(exitCode);
    } catch (error) {
      log("error", "shutdown_failed", {
        error: error instanceof Error ? error.message : error,
      });
      process.exit(1);
    }
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM", 0));
  process.on("SIGINT", () => void shutdown("SIGINT", 0));

  // Erros que ninguém tratou deixam o processo em estado incerto: registra e
  // reinicia limpo (o orquestrador sobe outra instância).
  process.on("unhandledRejection", (reason) => {
    log("error", "unhandled_rejection", {
      error: reason instanceof Error ? reason.stack : reason,
    });
    void shutdown("unhandledRejection", 1);
  });

  process.on("uncaughtException", (error) => {
    log("error", "uncaught_exception", { error: error.stack });
    void shutdown("uncaughtException", 1);
  });
};

void startServer();
