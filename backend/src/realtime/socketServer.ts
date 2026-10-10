import { Server as HttpServer } from "node:http";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { env } from "../config/env";
import { User } from "../models/User";

let io: Server | null = null;

export const initializeSocketServer = (httpServer: HttpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: env.cors.origins,
      credentials: true,
      methods: ["GET", "POST"],
    },
  });

  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token;

    if (typeof token !== "string" || !token) {
      return next(new Error("Token de autenticação não informado."));
    }

    let userId: string;

    try {
      const decoded = jwt.verify(token, env.jwtSecret, {
        algorithms: ["HS256"],
      });

      if (typeof decoded === "string" || typeof decoded.sub !== "string") {
        return next(new Error("Token inválido."));
      }

      userId = decoded.sub;
    } catch {
      return next(new Error("Token inválido ou expirado."));
    }

    try {
      const user = await User.findByPk(userId, { attributes: ["id"] });

      if (!user) {
        return next(new Error("Token inválido ou expirado."));
      }

      socket.data.userId = user.id;

      return next();
    } catch {
      return next(new Error("Não foi possível autenticar a conexão."));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId as string;

    socket.join(`user:${userId}`);
  });

  return io;
};

export const emitToUser = (userId: string, event: string, payload: unknown) => {
  io?.to(`user:${userId}`).emit(event, payload);
};

// Encerra todas as conexões do Socket.IO. O io.close() também fecha o servidor
// HTTP que ele usa, então é o primeiro passo do desligamento.
export const closeSocketServer = (): Promise<void> =>
  new Promise((resolve) => {
    if (!io) {
      resolve();
      return;
    }

    io.close(() => resolve());
    io = null;
  });
