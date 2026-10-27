import { Server as HttpServer } from "node:http";
import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import { Server, Socket } from "socket.io";
import { env } from "../config/env";
import { Conversation } from "../models/Conversation";
import { User } from "../models/User";
import { UserBlock } from "../models/UserBlock";

let io: Server | null = null;

// Conexões abertas por usuário (uma pessoa pode ter várias abas).
const onlineCounts = new Map<string, number>();

const isOnline = (userId: string) => (onlineCounts.get(userId) ?? 0) > 0;

const presenceRoom = (userId: string) => `presence:${userId}`;

// Conversa que este socket está vendo agora: só ela recebe/envia "digitando".
type Watching = {
  conversationId: string;
  otherUserId: string;
  blocked: boolean;
};

// Só participantes acompanham a presença um do outro, e só sem bloqueio.
const resolveWatch = async (
  conversationId: unknown,
  userId: string,
): Promise<Watching | null> => {
  if (typeof conversationId !== "string") return null;

  const conversation = await Conversation.findOne({
    where: {
      id: conversationId,
      [Op.or]: [{ userId }, { creatorId: userId }],
    },
    attributes: ["id", "userId", "creatorId"],
  });

  if (!conversation) return null;

  const otherUserId =
    conversation.userId === userId
      ? conversation.creatorId
      : conversation.userId;

  const block = await UserBlock.findOne({
    where: {
      [Op.or]: [
        { blockerId: userId, blockedId: otherUserId },
        { blockerId: otherUserId, blockedId: userId },
      ],
    },
    attributes: ["blockerId"],
  });

  return { conversationId: conversation.id, otherUserId, blocked: Boolean(block) };
};

const stopWatching = (socket: Socket) => {
  const watching = socket.data.watching as Watching | undefined;

  if (watching) {
    socket.leave(presenceRoom(watching.otherUserId));
    socket.data.watching = undefined;
  }
};

const registerConversationEvents = (socket: Socket, userId: string) => {
  // Abre uma conversa na tela: responde se o outro lado está online e passa a
  // receber "presence:changed" dele. Com bloqueio, nada de presença.
  socket.on("conversation:watch", async (conversationId, ack) => {
    stopWatching(socket);

    try {
      const watching = await resolveWatch(conversationId, userId);

      if (!watching) {
        if (typeof ack === "function") ack({ ok: false });
        return;
      }

      socket.data.watching = watching;

      if (!watching.blocked) {
        socket.join(presenceRoom(watching.otherUserId));
      }

      if (typeof ack === "function") {
        ack({
          ok: true,
          online: !watching.blocked && isOnline(watching.otherUserId),
        });
      }
    } catch {
      if (typeof ack === "function") ack({ ok: false });
    }
  });

  socket.on("conversation:unwatch", () => stopWatching(socket));

  // Repassa "digitando" só para o outro participante da conversa aberta.
  socket.on("conversation:typing", (payload) => {
    const watching = socket.data.watching as Watching | undefined;

    if (
      !watching ||
      watching.blocked ||
      typeof payload !== "object" ||
      payload === null ||
      payload.conversationId !== watching.conversationId
    ) {
      return;
    }

    emitToUser(watching.otherUserId, "conversation:typing", {
      conversationId: watching.conversationId,
      userId,
      typing: Boolean(payload.typing),
    });
  });
};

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
      const user = await User.findByPk(userId, {
        attributes: ["id", "blockedAt"],
      });

      if (!user || user.blockedAt) {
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

    const count = (onlineCounts.get(userId) ?? 0) + 1;
    onlineCounts.set(userId, count);

    // Só a primeira aba muda a presença; quem acompanha recebe o aviso.
    if (count === 1) {
      io?.to(presenceRoom(userId)).emit("presence:changed", {
        userId,
        online: true,
      });
    }

    registerConversationEvents(socket, userId);

    socket.on("disconnect", () => {
      const remaining = (onlineCounts.get(userId) ?? 1) - 1;

      if (remaining > 0) {
        onlineCounts.set(userId, remaining);
        return;
      }

      onlineCounts.delete(userId);
      io?.to(presenceRoom(userId)).emit("presence:changed", {
        userId,
        online: false,
      });
    });
  });

  return io;
};

export const emitToUser = (userId: string, event: string, payload: unknown) => {
  io?.to(`user:${userId}`).emit(event, payload);
};

// Conta bloqueada pela administração: derruba as conexões abertas na hora.
export const disconnectUserSockets = (userId: string) => {
  io?.in(`user:${userId}`).disconnectSockets(true);
};

// Bloqueio novo: corta na hora a presença e o "digitando" entre os dois, sem
// enviar nenhum aviso para quem foi bloqueado.
export const applyBlockToSockets = async (userA: string, userB: string) => {
  if (!io) return;

  for (const [self, other] of [
    [userA, userB],
    [userB, userA],
  ]) {
    const sockets = await io.in(`user:${self}`).fetchSockets();

    for (const socket of sockets) {
      const watching = socket.data.watching as Watching | undefined;

      if (watching?.otherUserId === other) {
        watching.blocked = true;
        socket.leave(presenceRoom(other));
      }
    }
  }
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
    onlineCounts.clear();
  });
