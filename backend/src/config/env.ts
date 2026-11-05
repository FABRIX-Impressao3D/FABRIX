import dotenv from "dotenv";
import path from "node:path";

dotenv.config({
  path: path.resolve(process.cwd(), "../.env"),
});

const getRequiredEnv = (name: string): string => {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`A variável de ambiente ${name} não foi definida.`);
  }

  return value;
};

const getOptionalEnv = (name: string): string | undefined => {
  const value = process.env[name]?.trim();

  return value || undefined;
};

const getPort = (name: string, fallback: number): number => {
  const value = getOptionalEnv(name);

  if (!value) {
    return fallback;
  }

  const port = Number(value);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`A variável ${name} deve ser uma porta válida.`);
  }

  return port;
};

const getPositiveInteger = (name: string, fallback: number): number => {
  const value = getOptionalEnv(name);

  if (!value) {
    return fallback;
  }

  const parsedValue = Number(value);

  if (!Number.isInteger(parsedValue) || parsedValue < 1) {
    throw new Error(`A variável ${name} deve ser um inteiro positivo.`);
  }

  return parsedValue;
};

const getTokenTtl = (name: string, fallback: string): string => {
  const value = getOptionalEnv(name) || fallback;

  if (!/^\d+[smhd]$/.test(value)) {
    throw new Error(
      `A variável ${name} deve usar o formato número + s, m, h ou d.`,
    );
  }

  return value;
};

const getBoolean = (name: string, fallback: boolean): boolean => {
  const value = getOptionalEnv(name);

  if (!value) {
    return fallback;
  }

  if (value === "true") {
    return true;
  }

  if (value === "false") {
    return false;
  }

  throw new Error(`A variável ${name} deve ser "true" ou "false".`);
};

const getTrustProxyHops = (): number => {
  const value = getOptionalEnv("TRUST_PROXY_HOPS");

  if (!value) {
    return 0;
  }

  const hops = Number(value);

  if (!Number.isInteger(hops) || hops < 0) {
    throw new Error(
      "A variável TRUST_PROXY_HOPS deve ser um inteiro maior ou igual a zero.",
    );
  }

  return hops;
};

const getNodeEnv = (): "development" | "test" | "production" => {
  const value = getOptionalEnv("NODE_ENV") || "development";

  if (value !== "development" && value !== "test" && value !== "production") {
    throw new Error(
      'A variável NODE_ENV deve ser "development", "test" ou "production".',
    );
  }

  return value;
};

const getStripePaymentMethods = (): string[] => {
  const allowed = ["card", "boleto", "pix"];
  const methods = (getOptionalEnv("STRIPE_PAYMENT_METHODS") || "card")
    .split(",")
    .map((method) => method.trim())
    .filter(Boolean);

  if (methods.length === 0 || methods.some((m) => !allowed.includes(m))) {
    throw new Error(
      "A variável STRIPE_PAYMENT_METHODS deve listar: card, boleto e/ou pix.",
    );
  }

  return methods;
};

const getIntegerInRange = (
  name: string,
  fallback: number,
  min: number,
  max: number,
): number => {
  const value = getOptionalEnv(name);

  if (!value) {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(
      `A variável ${name} deve ser um inteiro entre ${min} e ${max}.`,
    );
  }

  return parsed;
};

const nodeEnv = getNodeEnv();

const getStorageCredential = (
  name: string,
  developmentFallback: string,
): string => {
  const value = getOptionalEnv(name);

  if (nodeEnv !== "production") {
    return value || developmentFallback;
  }

  if (!value || value === developmentFallback) {
    throw new Error(
      `A variável ${name} deve ser definida com um valor próprio em produção.`,
    );
  }

  return value;
};

const jwtSecret = getRequiredEnv("JWT_SECRET");

if (jwtSecret.length < 32) {
  throw new Error("A variável JWT_SECRET deve ter pelo menos 32 caracteres.");
}

// O valor do .env.example é público: com ele qualquer um assina um token de
// admin.
if (nodeEnv === "production" && jwtSecret.startsWith("troque-este-valor")) {
  throw new Error(
    "A variável JWT_SECRET deve ser definida com um valor próprio em produção.",
  );
}

const storageBucketName = getOptionalEnv("S3_BUCKET_NAME") || "fabrix-storage";
const storagePublicBucketName =
  getOptionalEnv("S3_PUBLIC_BUCKET_NAME") || "fabrix-public";

if (storageBucketName === storagePublicBucketName) {
  throw new Error(
    "S3_BUCKET_NAME e S3_PUBLIC_BUCKET_NAME devem ser buckets diferentes.",
  );
}

export const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  // Só no servidor da demonstração: libera a seed com NODE_ENV=production.
  allowDemoSeed: getBoolean("ALLOW_DEMO_SEED", false),
  // Senha própria dos admins da demo (a das outras contas está no README).
  demoAdminPassword: getOptionalEnv("DEMO_ADMIN_PASSWORD"),
  port: getPort("PORT", getPort("API_PORT", 3333)),
  jwtSecret,
  trustProxyHops: getTrustProxyHops(),
  jwtAccessTokenTtl: getTokenTtl("JWT_ACCESS_TOKEN_TTL", "15m"),
  jwtRefreshTokenTtlDays: getPositiveInteger("JWT_REFRESH_TOKEN_TTL_DAYS", 30),
  // Sessão sem "manter conectado".
  jwtRefreshTokenShortTtlHours: getPositiveInteger(
    "JWT_REFRESH_TOKEN_SHORT_TTL_HOURS",
    24,
  ),
  orderPendingTtlMinutes: getPositiveInteger("ORDER_PENDING_TTL_MINUTES", 60),
  platformCommissionBps: getIntegerInRange(
    "PLATFORM_COMMISSION_BPS",
    1000,
    0,
    10000,
  ),
  payoutHoldDays: getIntegerInRange("PAYOUT_HOLD_DAYS", 7, 0, 90),
  frontendUrl: getOptionalEnv("FRONTEND_URL") || "http://localhost:5173",
  passwordResetTtlMinutes: getIntegerInRange(
    "PASSWORD_RESET_TTL_MINUTES",
    30,
    5,
    1440,
  ),

  // Limites por IP das rotas de recuperação de senha.
  passwordRateLimit: {
    forgotMax: getPositiveInteger("PASSWORD_FORGOT_RATE_LIMIT", 5),
    forgotWindowMinutes: getPositiveInteger(
      "PASSWORD_FORGOT_RATE_WINDOW_MINUTES",
      60,
    ),
    resetMax: getPositiveInteger("PASSWORD_RESET_RATE_LIMIT", 10),
    resetWindowMinutes: getPositiveInteger(
      "PASSWORD_RESET_RATE_WINDOW_MINUTES",
      15,
    ),
  },

  // Validar cupom: limite por usuário contra adivinhação de códigos.
  couponValidateRateLimit: {
    max: getPositiveInteger("COUPON_VALIDATE_RATE_LIMIT", 20),
    windowMinutes: getPositiveInteger(
      "COUPON_VALIDATE_RATE_WINDOW_MINUTES",
      15,
    ),
  },

  // Prazo de atendimento (horas) das filas do admin: define a prioridade
  // (vencido = alta; a partir de 75% do prazo = "prazo").
  queueSla: {
    applicationHours: getPositiveInteger("QUEUE_SLA_APPLICATION_HOURS", 48),
    reportHours: getPositiveInteger("QUEUE_SLA_REPORT_HOURS", 24),
    printHours: getPositiveInteger("QUEUE_SLA_PRINT_HOURS", 24),
  },

  // Consulta de CEP (usa um serviço externo): limite por usuário.
  cepLookupRateLimit: {
    max: getPositiveInteger("CEP_LOOKUP_RATE_LIMIT", 30),
    windowMinutes: getPositiveInteger("CEP_LOOKUP_RATE_WINDOW_MINUTES", 15),
  },

  // Limites por IP da newsletter: inscrição (manda e-mail) e confirmar/cancelar.
  newsletterRateLimit: {
    subscribeMax: getPositiveInteger("NEWSLETTER_SUBSCRIBE_RATE_LIMIT", 5),
    subscribeWindowMinutes: getPositiveInteger(
      "NEWSLETTER_SUBSCRIBE_RATE_WINDOW_MINUTES",
      60,
    ),
    actionMax: getPositiveInteger("NEWSLETTER_ACTION_RATE_LIMIT", 20),
    actionWindowMinutes: getPositiveInteger(
      "NEWSLETTER_ACTION_RATE_WINDOW_MINUTES",
      15,
    ),
  },

  // E-mail transacional. Sem SMTP_HOST nada é enviado: o conteúdo é só
  // registrado no log (útil em desenvolvimento).
  mail: {
    host: getOptionalEnv("SMTP_HOST"),
    port: getPort("SMTP_PORT", 587),
    secure: getBoolean("SMTP_SECURE", false),
    user: getOptionalEnv("SMTP_USER"),
    password: getOptionalEnv("SMTP_PASSWORD"),
    from: getOptionalEnv("MAIL_FROM") || "FABRIX <nao-responda@fabrix.local>",
    supportTo: getOptionalEnv("SUPPORT_EMAIL") || "ajuda@fabrix.local",
  },

  stripe: {
    secretKey: getRequiredEnv("STRIPE_SECRET_KEY"),
    webhookSecret: getRequiredEnv("STRIPE_WEBHOOK_SECRET"),
    paymentMethods: getStripePaymentMethods(),
    // Parcelamento do cartão no Checkout. Exige ativação na conta Stripe.
    installmentsEnabled: getBoolean("STRIPE_INSTALLMENTS_ENABLED", false),
  },

  // Área útil da impressora (mm): o modelo, já escalado, precisa caber nela.
  print: {
    bedXMm: getPositiveInteger("PRINT_BED_X_MM", 220),
    bedYMm: getPositiveInteger("PRINT_BED_Y_MM", 220),
    bedZMm: getPositiveInteger("PRINT_BED_Z_MM", 250),
  },

  // Arquivos enviados. Acima do teto da prévia o navegador demora demais e o
  // celular pode travar (o upload aceita até 250 MB).
  files: {
    previewMaxBytes:
      getIntegerInRange("PREVIEW_MAX_MB", 50, 1, 250) * 1024 * 1024,
    // Soma dos envios de cada conta em 24 h.
    uploadDailyQuotaBytes:
      getPositiveInteger("UPLOAD_DAILY_QUOTA_MB", 1024) * 1024 * 1024,
  },

  database: {
    host: getRequiredEnv("DB_HOST"),
    port: getPort("DB_PORT", 5432),
    name: getRequiredEnv("POSTGRES_DB"),
    user: getRequiredEnv("POSTGRES_USER"),
    password: getRequiredEnv("POSTGRES_PASSWORD"),
    // Conexões simultâneas máximas por instância da API.
    poolMax: getPositiveInteger("DB_POOL_MAX", 10),
    // Bancos gerenciados (RDS, Supabase, Neon...) normalmente exigem SSL.
    ssl: getBoolean("DB_SSL", false),
    // Use false só se o provedor usar certificado que o Node não reconhece.
    sslRejectUnauthorized: getBoolean("DB_SSL_REJECT_UNAUTHORIZED", true),
  },

  cors: {
    origins: (getOptionalEnv("CORS_ORIGINS") || "http://localhost:5173")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  },

  storage: {
    bucketName: storageBucketName,
    publicBucketName: storagePublicBucketName,
    region: getOptionalEnv("S3_REGION") || "us-east-1",
    endpoint: getOptionalEnv("S3_ENDPOINT"),
    publicEndpoint: getOptionalEnv("S3_PUBLIC_ENDPOINT"),
    forcePathStyle: getBoolean("S3_FORCE_PATH_STYLE", false),
    accessKeyId: getStorageCredential("S3_ACCESS_KEY_ID", "minioadmin"),
    secretAccessKey: getStorageCredential("S3_SECRET_ACCESS_KEY", "minioadmin"),
  },
};
