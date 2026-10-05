import { Server as HttpServer } from "node:http";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { env } from "../config/env";

let io: Server | null = null;

export const initializeSocketServer = (httpServer: HttpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: env.cors.origins,
      credentials: true,
      methods: ["GET", "POST"],
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;

    if (typeof token !== "string" || !token) {
      return next(new Error("Token de autenticação não informado."));
    }

    try {
      const decoded = jwt.verify(token, env.jwtSecret);

      if (typeof decoded === "string" || typeof decoded.sub !== "string") {
        return next(new Error("Token inválido."));
      }

      socket.data.userId = decoded.sub;

      return next();
    } catch {
      return next(new Error("Token inválido ou expirado."));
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
