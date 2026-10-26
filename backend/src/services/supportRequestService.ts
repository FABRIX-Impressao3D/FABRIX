import { cast, col, Op, where, type WhereOptions } from "sequelize";
import { sequelize } from "../config/database";
import { env } from "../config/env";
import { AppError } from "../errors/AppError";
import { AdminAuditLog } from "../models/AdminAuditLog";
import {
  SupportRequest,
  SupportRequestStatus,
  SupportSubject,
} from "../models/SupportRequest";
import { User } from "../models/User";
import { mailProvider } from "../providers/MailProvider/implementations/NodemailerMailProvider";
import {
  buildSupportConfirmationEmail,
  buildSupportTeamEmail,
} from "../providers/MailProvider/templates/supportRequestEmails";
import { escapeLike } from "./adminUserService";
import { AuditLogService } from "./auditLogService";

export const SUPPORT_SUBJECT_LABELS: Record<SupportSubject, string> = {
  compras: "Compras e pagamentos",
  impressao: "Impressão e entrega",
  conta: "Conta e segurança",
  vender: "Quero vender",
  outro: "Outro assunto",
};

export interface CreateSupportRequestInput {
  userId: string | null;
  name: string;
  email: string;
  subject: SupportSubject;
  orderReference: string | null;
  message: string;
}

export interface SupportListFilters {
  status: SupportRequestStatus | null;
  subject: SupportSubject | null;
  q: string | null;
  page: number;
  limit: number;
}

// Código curto para a pessoa citar ao falar com a equipe; o id real é o UUID.
export const formatSupportProtocol = (id: string): string =>
  `AJD-${id.slice(0, 8).toUpperCase()}`;

export class SupportRequestService {
  public async create(input: CreateSupportRequestInput) {
    const request = await SupportRequest.create({
      ...input,
      consentedAt: new Date(),
    });

    const protocol = formatSupportProtocol(request.id);
    const data = {
      ...input,
      protocol,
      subjectLabel: SUPPORT_SUBJECT_LABELS[input.subject],
    };

    // O chamado já está salvo: uma falha de e-mail não vira erro para quem
    // escreveu, só fica registrada no log.
    const results = await Promise.allSettled([
      mailProvider.send(buildSupportTeamEmail(env.mail.supportTo, data)),
      mailProvider.send(buildSupportConfirmationEmail(data)),
    ]);

    for (const result of results) {
      if (result.status === "rejected") {
        console.error(
          JSON.stringify({
            timestamp: new Date().toISOString(),
            level: "error",
            event: "support_request_email_failed",
            supportRequestId: request.id,
            message:
              result.reason instanceof Error
                ? result.reason.message
                : String(result.reason),
          }),
        );
      }
    }

    return { id: request.id, protocol, createdAt: request.createdAt };
  }

  public async list({ status, subject, q, page, limit }: SupportListFilters) {
    const conditions: WhereOptions<SupportRequest>[] = [];

    if (subject) conditions.push({ subject });

    if (q) {
      const pattern = `%${escapeLike(q)}%`;
      // "AJD-1A2B3C4D" (ou só o código) acha pelo começo do id.
      const protocol = /^(?:AJD-)?([0-9a-f]{4,8})$/i.exec(q)?.[1];

      conditions.push({
        [Op.or]: [
          { name: { [Op.iLike]: pattern } },
          { email: { [Op.iLike]: pattern } },
          { orderReference: { [Op.iLike]: pattern } },
          ...(protocol
            ? [
                where(cast(col("SupportRequest.id"), "text"), {
                  [Op.like]: `${protocol.toLowerCase()}%`,
                }),
              ]
            : []),
        ],
      });
    }

    const [{ count, rows }, grouped] = await Promise.all([
      SupportRequest.findAndCountAll({
        where: { [Op.and]: status ? [...conditions, { status }] : conditions },
        // Abertos funcionam como fila: o mais antigo primeiro.
        order: [["createdAt", status === "open" ? "ASC" : "DESC"]],
        limit,
        offset: (page - 1) * limit,
      }),
      // Contadores das abas: respeitam busca e assunto, mas não o status.
      SupportRequest.count({
        where: { [Op.and]: conditions },
        group: ["status"],
      }),
    ]);

    const counts: Record<SupportRequestStatus, number> = {
      open: 0,
      answered: 0,
      closed: 0,
    };
    for (const row of grouped) {
      counts[row.status as SupportRequestStatus] = row.count;
    }

    return {
      items: rows,
      counts,
      pagination: {
        page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  public async getById(id: string) {
    const request = await SupportRequest.findByPk(id, {
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email"],
          required: false,
        },
      ],
    });

    if (!request) {
      throw new AppError("Chamado não encontrado.", 404);
    }

    const history = await AdminAuditLog.findAll({
      where: { targetType: "support_request", targetId: id },
      include: [
        {
          model: User,
          as: "actor",
          attributes: ["id", "name"],
          required: false,
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    return { request, history };
  }

  public async updateStatus(
    id: string,
    status: SupportRequestStatus,
    note: string | null,
    adminId: string,
  ) {
    return sequelize.transaction(async (transaction) => {
      // Trava a linha: dois admins mudando ao mesmo tempo não gravam um
      // "de → para" errado no histórico.
      const request = await SupportRequest.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!request) {
        throw new AppError("Chamado não encontrado.", 404);
      }

      if (request.status === status) {
        throw new AppError("O chamado já está com esse status.", 409);
      }

      const from = request.status;
      await request.update({ status }, { transaction });

      await new AuditLogService().record(
        {
          actorId: adminId,
          action: "support_request.status_changed",
          targetType: "support_request",
          targetId: request.id,
          // Sem nome nem e-mail: só o protocolo identifica o chamado.
          metadata: {
            protocol: formatSupportProtocol(request.id),
            from,
            to: status,
            ...(note && { note }),
          },
        },
        transaction,
      );

      return request;
    });
  }
}
