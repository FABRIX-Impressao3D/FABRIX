import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";
import { sellerApplicationRoutes } from "./routes/sellerApplicationRoutes";
import { StripeWebhookController } from "./controllers/stripeWebhookController";
import { sellerDashboardRoutes } from "./routes/sellerDashboardRoutes";
import { supportRequestRoutes } from "./routes/supportRequestRoutes";
import { contentReportRoutes } from "./routes/contentReportRoutes";
import { digitalModelRoutes } from "./routes/digitalModelRoutes";
import { printRequestRoutes } from "./routes/printRequestRoutes";
import { conversationRoutes } from "./routes/conversationRoutes";
import { notificationRoutes } from "./routes/notificationRoutes";
import { newsletterRoutes } from "./routes/newsletterRoutes";
import { userBlockRoutes } from "./routes/userBlockRoutes";
import { categoryRoutes } from "./routes/categoryRoutes";
import { purchaseRoutes } from "./routes/purchaseRoutes";
import { favoriteRoutes } from "./routes/favoriteRoutes";
import { shippingRoutes } from "./routes/shippingRoutes";
import { paymentRoutes } from "./routes/paymentRoutes";
import { requestLogger } from "./middlewares/requestLogger";
import { creatorRoutes } from "./routes/creatorRoutes";
import { commentRoutes } from "./routes/commentRoutes";
import { addressRoutes } from "./routes/addressRoutes";
import { couponRoutes } from "./routes/couponRoutes";
import { healthRoutes } from "./routes/healthRoutes";
import { uploadRoutes } from "./routes/uploadRoutes";
import { followRoutes } from "./routes/followRoutes";
import { openApiSpec } from "./config/openapi";
import { orderRoutes } from "./routes/orderRoutes";
import { adminRoutes } from "./routes/adminRoutes";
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

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  // Só tentativas que falham contam: protege contra força bruta sem
  // bloquear quem entra normalmente várias vezes.
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Muitas tentativas de login. Tente novamente mais tarde.",
  },
});

const refreshRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Muitas renovações de sessão. Tente novamente em alguns minutos.",
  },
});

// Pedir o link manda e-mail: limite baixo evita spam na caixa de terceiros.
const forgotPasswordRateLimiter = rateLimit({
  windowMs: env.passwordRateLimit.forgotWindowMinutes * 60 * 1000,
  limit: env.passwordRateLimit.forgotMax,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Muitos pedidos de recuperação de senha. Tente novamente mais tarde.",
  },
});

const resetPasswordRateLimiter = rateLimit({
  windowMs: env.passwordRateLimit.resetWindowMinutes * 60 * 1000,
  limit: env.passwordRateLimit.resetMax,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Muitas tentativas de redefinição. Tente novamente mais tarde.",
  },
});

// Inscrever manda e-mail para terceiros: limite baixo. Confirmar e cancelar
// são mais folgados, mas também limitados contra adivinhação de tokens.
const newsletterSubscribeRateLimiter = rateLimit({
  windowMs: env.newsletterRateLimit.subscribeWindowMinutes * 60 * 1000,
  limit: env.newsletterRateLimit.subscribeMax,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Muitas inscrições a partir deste endereço. Tente novamente mais tarde.",
  },
});

const newsletterActionRateLimiter = rateLimit({
  windowMs: env.newsletterRateLimit.actionWindowMinutes * 60 * 1000,
  limit: env.newsletterRateLimit.actionMax,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Muitas tentativas. Tente novamente em alguns minutos.",
  },
});

app.disable("x-powered-by");

// Só confie em X-Forwarded-For se houver proxy reverso na frente da API.
// O valor é o número de proxies entre o cliente e a API.
if (env.trustProxyHops > 0) {
  app.set("trust proxy", env.trustProxyHops);
}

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

// Precisa ficar antes do useJson (body cru)
app.post(
  "/api/webhooks/stripe",
  express.raw({ type: "application/json" }),
  new StripeWebhookController().handle,
);

app.use(express.json({ limit: "1mb" }));

app.use(express.json({ limit: "1mb" }));

app.use((req, res, next) => {
  if (req.body === undefined) {
    req.body = {};
  }

  next();
});

app.use("/api", apiRateLimiter);

app.use("/health", healthRoutes);
app.use("/api/users", userRoutes);
app.use("/api/auth/login", loginRateLimiter);
app.use("/api/auth/refresh", refreshRateLimiter);
app.use("/api/auth/forgot-password", forgotPasswordRateLimiter);
app.use("/api/auth/reset-password", resetPasswordRateLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/newsletter/subscribe", newsletterSubscribeRateLimiter);
app.use("/api/newsletter/confirm", newsletterActionRateLimiter);
app.use("/api/newsletter/unsubscribe", newsletterActionRateLimiter);
app.use("/api/newsletter", newsletterRoutes);
app.use("/api/support-requests", supportRequestRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/digital-models", digitalModelRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/addresses", addressRoutes);
app.use("/api/shipping", shippingRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/purchases", purchaseRoutes);
app.use("/api/print-requests", printRequestRoutes);
app.use("/api/seller-applications", sellerApplicationRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/seller", sellerDashboardRoutes);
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
