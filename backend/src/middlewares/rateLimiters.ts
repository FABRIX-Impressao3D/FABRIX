import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { env } from "../config/env";
import { AuthenticatedRequest } from "./authMiddleware";

interface LimiterOptions {
  windowMs: number;
  // Limite em produção. Fora dela vale 10x, para não atrapalhar o
  // desenvolvimento e os testes manuais.
  limit: number;
  message: string;
}

const createLimiter = ({ windowMs, limit, message }: LimiterOptions) =>
  rateLimit({
    windowMs,
    limit: env.isProduction ? limit : limit * 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    // Usuário logado conta por conta; anônimo, por IP. Por isso estes
    // limitadores devem vir DEPOIS do authenticate na cadeia da rota.
    keyGenerator: (req) => {
      const { userId } = req as AuthenticatedRequest;

      return userId ?? ipKeyGenerator(req.ip ?? "unknown");
    },
    message: { error: message },
  });

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

// Cadastro de conta (por IP): evita criação em massa de usuários.
export const signupLimiter = createLimiter({
  windowMs: HOUR,
  limit: 10,
  message:
    "Muitos cadastros a partir deste endereço. Tente novamente mais tarde.",
});

// Edição do próprio perfil (por usuário: vem depois do authenticate).
export const profileUpdateLimiter = createLimiter({
  windowMs: HOUR,
  limit: 20,
  message: "Muitas alterações de perfil. Tente novamente mais tarde.",
});

// Validação de cupom (por usuário, depois do authenticate): evita testar
// códigos em massa. Configurável por env.
export const couponValidateLimiter = createLimiter({
  windowMs: env.couponValidateRateLimit.windowMinutes * MINUTE,
  limit: env.couponValidateRateLimit.max,
  message: "Muitas tentativas de cupom. Tente novamente em alguns minutos.",
});

// Consulta de CEP (por usuário): protege o serviço externo e a nossa fila.
export const cepLookupLimiter = createLimiter({
  windowMs: env.cepLookupRateLimit.windowMinutes * MINUTE,
  limit: env.cepLookupRateLimit.max,
  message: "Muitas consultas de CEP. Tente novamente em alguns minutos.",
});

export const commentLimiter = createLimiter({
  windowMs: 10 * MINUTE,
  limit: 20,
  message: "Muitos comentários em pouco tempo. Aguarde alguns minutos.",
});

export const reportLimiter = createLimiter({
  windowMs: HOUR,
  limit: 10,
  message: "Muitas denúncias em pouco tempo. Tente novamente mais tarde.",
});

// Seguir, deixar de seguir, bloquear e desbloquear.
export const socialActionLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 60,
  message: "Muitas ações em pouco tempo. Tente novamente em alguns minutos.",
});

// Curtir e favoritar.
export const reactionLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 120,
  message: "Muitas ações em pouco tempo. Tente novamente em alguns minutos.",
});

export const uploadLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 20,
  message: "Muitos envios de arquivo. Tente novamente em alguns minutos.",
});

// Cada chamada cria sessão no Stripe: protege a cota da API e o custo.
export const checkoutLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 30,
  message: "Muitas tentativas de pagamento. Tente novamente em alguns minutos.",
});

export const printRequestLimiter = createLimiter({
  windowMs: HOUR,
  limit: 20,
  message: "Muitas solicitações de impressão. Tente novamente mais tarde.",
});

// Cada contato manda dois e-mails. Por conta quando logado, por IP para
// visitantes (vem depois do authenticateOptional).
export const supportRequestLimiter = createLimiter({
  windowMs: HOUR,
  limit: 5,
  message: "Muitas mensagens em pouco tempo. Tente novamente mais tarde.",
});

// Cada visualização gera um link do arquivo: segura quem tenta baixar o
// catálogo inteiro pela prévia. Vem depois do authenticateOptional.
export const previewLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 60,
  message:
    "Muitas visualizações em 3D em pouco tempo. Tente novamente em alguns minutos.",
});