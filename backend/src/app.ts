import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";
import { sellerApplicationRoutes } from "./routes/sellerApplicationRoutes";
import { contentReportRoutes } from "./routes/contentReportRoutes";
import { digitalModelRoutes } from "./routes/digitalModelRoutes";
import { printRequestRoutes } from "./routes/printRequestRoutes";
import { conversationRoutes } from "./routes/conversationRoutes";
import { notificationRoutes } from "./routes/notificationRoutes";
import { userBlockRoutes } from "./routes/userBlockRoutes";
import { categoryRoutes } from "./routes/categoryRoutes";
import { purchaseRoutes } from "./routes/purchaseRoutes";
import { favoriteRoutes } from "./routes/favoriteRoutes";
import { paymentRoutes } from "./routes/paymentRoutes";
import { requestLogger } from "./middlewares/requestLogger";
import { creatorRoutes } from "./routes/creatorRoutes";
import { commentRoutes } from "./routes/commentRoutes";
import { healthRoutes } from "./routes/healthRoutes";
import { uploadRoutes } from "./routes/uploadRoutes";
import { followRoutes } from "./routes/followRoutes";
import { openApiSpec } from "./config/openapi";
import { orderRoutes } from "./routes/orderRoutes";
import { userRoutes } from "./routes/userRoutes";
import { authRoutes } from "./routes/authRoutes";
import { cartRoutes } from "./routes/cartRoutes";
import { requestId } from "./middlewares/requestId";
import { AppError } from "./errors/AppError";
import { env } from "./config/env";
import swaggerUi from "swagger-ui-express";
import rateLimit from "express-rate-limit";
import express from "express";
import helmet from "helmet";
import cors from "cors";

const app = express();

const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Muitas requisições. Tente novamente em alguns minutos.",
  },
});

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Muitas tentativas de autenticação. Tente novamente mais tarde.",
  },
});

app.disable("x-powered-by");

app.use(requestId);
app.use(requestLogger);
app.use(helmet());

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.cors.origins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new AppError("Origem não permitida.", 403));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  }),
);

app.use(express.json({ limit: "1mb" }));

app.use("/api", apiRateLimiter);

app.use("/health", healthRoutes);
app.use("/api/users", userRoutes);
app.use("/api/auth", authRateLimiter, authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/digital-models", digitalModelRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/purchases", purchaseRoutes);
app.use("/api/print-requests", printRequestRoutes);
app.use("/api/seller-applications", sellerApplicationRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/creators", creatorRoutes);
app.use("/api", favoriteRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api", followRoutes);
app.use("/api", userBlockRoutes);
app.use("/api/reports", contentReportRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/notifications", notificationRoutes);

app.get("/openapi.json", (_req, res) => {
  return res.json(openApiSpec);
});
app.use(
  "/docs",
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, {
    customSiteTitle: "FABRIX API Docs",
  }),
);

app.use(notFoundHandler);
app.use(errorHandler);

export { app };
