import { cast, col, fn, Op, UniqueConstraintError, where } from "sequelize";
import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import {
  ContentReport,
  ContentReportReason,
  ContentReportStatus,
  ContentReportTargetType,
} from "../models/ContentReport";
import { Conversation } from "../models/Conversation";
import { ConversationMessage } from "../models/ConversationMessage";
import { DigitalModel } from "../models/DigitalModel";
import { ModelComment } from "../models/ModelComment";
import { User } from "../models/User";
import { emitToUser } from "../realtime/socketServer";
import { AuditLogService } from "./auditLogService";
import { NotificationService } from "./notificationService";

type ReportModelSummary = {
  id: string;
  title: string;
  status: DigitalModel["status"];
  thumbnailUrl: string | null;
  seller: { id: string; name: string } | null;
};

// Mensagens da conversa até a denunciada (só no detalhe do admin).
type ReportMessageContext = {
  id: string;
  body: string;
  createdAt: Date;
  deleted: boolean;
  sender: { id: string; name: string } | null;
  reported: boolean;
};

const MESSAGE_CONTEXT_SIZE = 12;

// Mesmo formato do detalhe da denúncia (getTargetSummary).
export type ReportTarget =
  | {
      type: "comment";
      id: string;
      body: string;
      status: ModelComment["status"];
      createdAt: Date;
      author: { id: string; name: string } | null;
      digitalModel: ReportModelSummary | null;
    }
  | ({ type: "model" } & ReportModelSummary)
  | {
      // Denúncia de conversa: aponta para a última mensagem da outra pessoa.
      type: "message";
      id: string;
      conversationId: string;
      body: string;
      createdAt: Date;
      deleted: boolean;
      sender: { id: string; name: string } | null;
      context?: ReportMessageContext[];
    };

export class ContentReportService {
  private readonly notificationService = new NotificationService();
  private readonly auditLogService = new AuditLogService();

  private async ensureReportableComment(commentId: string) {
    const comment = await ModelComment.findByPk(commentId);

    if (!comment || comment.status === "deleted") {
      throw new AppError("Comentário não encontrado.", 404);
    }

    return comment;
  }

  // Denúncias feitas por esta pessoa (mais recentes primeiro).
  public async getMine(
    reporterId: string,
    status: ContentReportStatus | null,
    page = 1,
    limit = 10,
  ) {
    const { count, rows } = await ContentReport.findAndCountAll({
      where: { reporterId, ...(status ? { status } : {}) },
      order: [["createdAt", "DESC"]],
      limit,
      offset: (page - 1) * limit,
    });

    return {
      items: rows,
      targets: await this.resolveTargets(rows),
      pagination: {
        page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  // Só o próprio denunciante enxerga: outra pessoa recebe 404, não 403.
  public async getMineById(reporterId: string, reportId: string) {
    const report = await ContentReport.findOne({
      where: { id: reportId, reporterId },
    });

    if (!report) {
      throw new AppError("Denúncia não encontrada.", 404);
    }

    const targets = await this.resolveTargets([report]);

    return { report, target: targets.get(report.id) ?? null };
  }

  public async createCommentReport(
    reporterId: string,
    commentId: string,
    reason: ContentReportReason,
    details: string | null,
  ) {
    const comment = await this.ensureReportableComment(commentId);

    if (comment.authorId === reporterId) {
      throw new AppError(
        "Você não pode denunciar o seu próprio comentário.",
        400,
      );
    }

    if (comment.status === "hidden") {
      throw new AppError("Este comentário já foi ocultado.", 400);
    }

    const existingReport = await ContentReport.findOne({
      where: {
        reporterId,
        targetType: "comment",
        targetId: commentId,
      },
    });

    if (existingReport) {
      throw new AppError("Você já denunciou este comentário.", 409);
    }

    try {
      return await ContentReport.create({
        reporterId,
        targetType: "comment",
        targetId: commentId,
        reason,
        details,
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new AppError("Você já denunciou este comentário.", 409);
      }

      throw error;
    }
  }

  public async createModelReport(
    reporterId: string,
    digitalModelId: string,
    reason: ContentReportReason,
    details: string | null,
  ) {
    const model = await DigitalModel.findOne({
      where: { id: digitalModelId, status: "published" },
    });

    if (!model) {
      throw new AppError("Modelo digital não encontrado.", 404);
    }

    if (model.sellerId === reporterId) {
      throw new AppError("Você não pode denunciar o seu próprio modelo.", 400);
    }

    const existingReport = await ContentReport.findOne({
      where: { reporterId, targetType: "model", targetId: digitalModelId },
    });

    if (existingReport) {
      throw new AppError("Você já denunciou este modelo.", 409);
    }

    try {
      return await ContentReport.create({
        reporterId,
        targetType: "model",
        targetId: digitalModelId,
        reason,
        details,
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new AppError("Você já denunciou este modelo.", 409);
      }

      throw error;
    }
  }

  // Denúncia de conversa: registra a última mensagem da outra pessoa. Uma
  // denúncia por mensagem; se chegarem mensagens novas, dá para denunciar de novo.
  public async createConversationReport(
    reporterId: string,
    conversationId: string,
    reason: ContentReportReason,
    details: string | null,
  ) {
    const conversation = await Conversation.findOne({
      where: {
        id: conversationId,
        [Op.or]: [{ userId: reporterId }, { creatorId: reporterId }],
      },
    });

    if (!conversation) {
      throw new AppError("Conversa não encontrada.", 404);
    }

    const otherId =
      conversation.userId === reporterId
        ? conversation.creatorId
        : conversation.userId;

    const message = await ConversationMessage.findOne({
      where: { conversationId, senderId: otherId, deletedAt: null },
      order: [["createdAt", "DESC"]],
    });

    if (!message) {
      throw new AppError(
        "Ainda não há mensagens da outra pessoa para denunciar.",
        400,
      );
    }

    const alreadyReported =
      "Você já denunciou esta conversa. Se chegarem mensagens novas, você pode denunciar de novo.";

    const existingReport = await ContentReport.findOne({
      where: { reporterId, targetType: "message", targetId: message.id },
    });

    if (existingReport) {
      throw new AppError(alreadyReported, 409);
    }

    try {
      return await ContentReport.create({
        reporterId,
        targetType: "message",
        targetId: message.id,
        reason,
        details,
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new AppError(alreadyReported, 409);
      }

      throw error;
    }
  }

  // Resumo do conteúdo denunciado, com uma consulta por tipo (sem N+1).
  // Alvo apagado vira null. Mensagem de conversa só aparece quando denunciada,
  // e o histórico ao redor dela só no detalhe do admin (getTargetSummary).
  public async resolveTargets(
    reports: ContentReport[],
  ): Promise<Map<string, ReportTarget | null>> {
    const result = new Map<string, ReportTarget | null>();
    const commentIds = new Set<string>();
    const modelIds = new Set<string>();
    const messageIds = new Set<string>();

    for (const report of reports) {
      result.set(report.id, null);

      if (report.targetType === "comment") commentIds.add(report.targetId);
      if (report.targetType === "model") modelIds.add(report.targetId);
      if (report.targetType === "message") messageIds.add(report.targetId);
    }

    const [comments, models, messages] = await Promise.all([
      commentIds.size > 0
        ? ModelComment.findAll({
            where: { id: [...commentIds] },
            include: [
              { model: User, as: "author", attributes: ["id", "name"] },
              {
                model: DigitalModel,
                as: "digitalModel",
                attributes: [
                  "id",
                  "title",
                  "status",
                  "thumbnailUrl",
                  "sellerId",
                ],
                include: [
                  { model: User, as: "seller", attributes: ["id", "name"] },
                ],
              },
            ],
          })
        : [],
      modelIds.size > 0
        ? DigitalModel.findAll({
            where: { id: [...modelIds] },
            attributes: ["id", "title", "status", "thumbnailUrl", "sellerId"],
            include: [
              { model: User, as: "seller", attributes: ["id", "name"] },
            ],
          })
        : [],
      messageIds.size > 0
        ? ConversationMessage.findAll({
            where: { id: [...messageIds] },
            include: [{ model: User, as: "sender", attributes: ["id", "name"] }],
          })
        : [],
    ]);

    const commentById = new Map(comments.map((item) => [item.id, item]));
    const modelById = new Map(models.map((item) => [item.id, item]));
    const messageById = new Map(messages.map((item) => [item.id, item]));

    for (const report of reports) {
      if (report.targetType === "comment") {
        const comment = commentById.get(report.targetId);

        if (comment) {
          const author = comment.get("author") as User | undefined;
          const digitalModel = comment.get("digitalModel") as
            | DigitalModel
            | undefined;

          result.set(report.id, {
            type: "comment",
            id: comment.id,
            // Texto completo mesmo se já oculto: o admin precisa ver o que foi denunciado.
            body: comment.body,
            status: comment.status,
            createdAt: comment.createdAt,
            author: author ? { id: author.id, name: author.name } : null,
            digitalModel: digitalModel
              ? this.summarizeModel(digitalModel)
              : null,
          });
        }
      } else if (report.targetType === "model") {
        const model = modelById.get(report.targetId);

        if (model) {
          result.set(report.id, {
            type: "model",
            ...this.summarizeModel(model),
          });
        }
      } else if (report.targetType === "message") {
        const message = messageById.get(report.targetId);

        if (message) {
          const sender = message.get("sender") as User | undefined;

          result.set(report.id, {
            type: "message",
            id: message.id,
            conversationId: message.conversationId,
            // Texto mesmo se já removido: é a evidência da denúncia.
            body: message.body,
            createdAt: message.createdAt,
            deleted: message.deletedAt !== null,
            sender: sender ? { id: sender.id, name: sender.name } : null,
          });
        }
      }
    }

    return result;
  }

  // Últimas mensagens da conversa até a denunciada (inclusive), em ordem
  // cronológica. Removidas aparecem marcadas: o admin vê o contexto real.
  private async getMessageContext(
    conversationId: string,
    reportedMessageId: string,
    reportedAt: Date,
  ): Promise<ReportMessageContext[]> {
    const rows = await ConversationMessage.findAll({
      where: { conversationId, createdAt: { [Op.lte]: reportedAt } },
      include: [{ model: User, as: "sender", attributes: ["id", "name"] }],
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
      limit: MESSAGE_CONTEXT_SIZE,
    });

    return rows.reverse().map((message) => {
      const sender = message.get("sender") as User | undefined;

      return {
        id: message.id,
        body: message.body,
        createdAt: message.createdAt,
        deleted: message.deletedAt !== null,
        sender: sender ? { id: sender.id, name: sender.name } : null,
        reported: message.id === reportedMessageId,
      };
    });
  }

  // Protocolo exibido na tela: "DEN-2026-AB12" (ano + 4 primeiros caracteres do
  // id). Também aceita só o trecho do id ("AB12") ou o id completo.
  private reportSearchFilter(search: string) {
    const [, year, idPart] =
      /^(?:DEN-(\d{4})-)?([0-9a-f-]{1,36})$/i.exec(search.trim()) ?? [];

    if (!idPart) {
      throw new AppError(
        "Informe o protocolo (ex.: DEN-2026-AB12) ou o início do identificador da denúncia.",
        400,
      );
    }

    return [
      where(cast(col("ContentReport.id"), "text"), {
        [Op.iLike]: `${idPart}%`,
      }),
      ...(year
        ? [
            where(fn("date_part", "year", col("ContentReport.created_at")), {
              [Op.eq]: Number(year),
            }),
          ]
        : []),
    ];
  }

  public async getReports(
    filters: {
      status: ContentReportStatus | null;
      targetType: ContentReportTargetType | null;
      search: string | null;
    },
    page = 1,
    limit = 20,
  ) {
    const offset = (page - 1) * limit;

    const base = [
      ...(filters.targetType ? [{ targetType: filters.targetType }] : []),
      ...(filters.search ? this.reportSearchFilter(filters.search) : []),
    ];

    const [{ count, rows }, grouped] = await Promise.all([
      ContentReport.findAndCountAll({
        where: {
          [Op.and]: [
            ...base,
            ...(filters.status ? [{ status: filters.status }] : []),
          ],
        },
        include: [
          {
            model: User,
            as: "reporter",
            attributes: ["id", "name"],
            required: true,
          },
          {
            model: User,
            as: "reviewedBy",
            attributes: ["id", "name"],
            required: false,
          },
        ],
        order: [["createdAt", "DESC"]],
        limit,
        offset,
        distinct: true,
      }),
      // Contagens das abas: respeitam busca e tipo, mas não a aba escolhida.
      ContentReport.findAll({
        attributes: ["status", [fn("COUNT", col("id")), "total"]],
        where: { [Op.and]: base },
        group: ["status"],
        raw: true,
      }) as unknown as Promise<{ status: ContentReportStatus; total: string }[]>,
    ]);

    const counts: Record<ContentReportStatus, number> = {
      pending: 0,
      reviewed: 0,
      dismissed: 0,
    };

    for (const row of grouped) {
      counts[row.status] = Number(row.total);
    }

    const targets = await this.resolveTargets(rows);

    return {
      items: rows,
      targets,
      counts,
      pagination: {
        page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  public async getById(reportId: string) {
    const report = await ContentReport.findByPk(reportId, {
      include: [
        { model: User, as: "reporter", attributes: ["id", "name"] },
        { model: User, as: "reviewedBy", attributes: ["id", "name"] },
      ],
    });

    if (!report) {
      throw new AppError("Denúncia não encontrada.", 404);
    }

    return { report, target: await this.getTargetSummary(report) };
  }

  private summarizeModel(model: DigitalModel) {
    const seller = model.get("seller") as User | undefined;

    return {
      id: model.id,
      title: model.title,
      status: model.status,
      thumbnailUrl: model.thumbnailUrl,
      seller: seller ? { id: seller.id, name: seller.name } : null,
    };
  }

  // Resumo do conteúdo denunciado para a análise. Se o conteúdo não existe
  // mais, volta null e a denúncia continua analisável. Mensagem ganha o
  // histórico da conversa até ela.
  private async getTargetSummary(report: ContentReport) {
    const targets = await this.resolveTargets([report]);
    const target = targets.get(report.id) ?? null;

    if (target?.type === "message") {
      target.context = await this.getMessageContext(
        target.conversationId,
        target.id,
        target.createdAt,
      );
    }

    return target;
  }

  // "reviewed" = denúncia procedente. Por padrão o comentário é ocultado na
  // mesma transação (hideContent = false só registra a análise).
  public async review(
    reportId: string,
    reviewerId: string,
    status: Extract<ContentReportStatus, "reviewed" | "dismissed">,
    resolutionNote: string | null,
    hideContent = true,
  ) {
    const outcome = await sequelize.transaction(async (transaction) => {
      // Trava a denúncia: duas análises simultâneas não geram ação duplicada.
      const report = await ContentReport.findByPk(reportId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!report) {
        throw new AppError("Denúncia não encontrada.", 404);
      }

      if (report.status !== "pending") {
        throw new AppError(
          "Apenas denúncias pendentes podem ser analisadas.",
          400,
        );
      }

      const reviewedAt = new Date();

      await report.update(
        {
          status,
          reviewedByUserId: reviewerId,
          reviewedAt,
          resolutionNote,
        },
        { transaction },
      );

      let hiddenComment: ModelComment | null = null;
      let removedMessage: ConversationMessage | null = null;
      let resolvedReports: ContentReport[] = [];

      if (
        status === "reviewed" &&
        hideContent &&
        report.targetType === "comment"
      ) {
        const comment = await ModelComment.findByPk(report.targetId, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (comment && comment.status === "active") {
          await comment.update(
            {
              status: "hidden",
              moderatedByUserId: reviewerId,
              moderationReason: `Denúncia procedente (${report.reason}).`,
              hiddenAt: reviewedAt,
            },
            { transaction },
          );

          hiddenComment = comment;
        }

        // Outras denúncias pendentes do mesmo comentário ficam resolvidas
        // junto, para não sobrar fila duplicada.
        if (comment && comment.status === "hidden") {
          resolvedReports = await ContentReport.findAll({
            where: {
              targetType: "comment",
              targetId: report.targetId,
              status: "pending",
              id: { [Op.ne]: report.id },
            },
            transaction,
            lock: transaction.LOCK.UPDATE,
          });

          for (const related of resolvedReports) {
            await related.update(
              {
                status: "reviewed",
                reviewedByUserId: reviewerId,
                reviewedAt,
                resolutionNote:
                  "Resolvida junto com outra denúncia do mesmo comentário.",
              },
              { transaction },
            );
          }
        }
      }

      // Mensagem procedente sai da conversa para os dois (fica guardada como
      // evidência). As outras denúncias da mesma mensagem resolvem junto.
      if (
        status === "reviewed" &&
        hideContent &&
        report.targetType === "message"
      ) {
        const message = await ConversationMessage.findByPk(report.targetId, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (message && !message.deletedAt) {
          await message.update({ deletedAt: reviewedAt }, { transaction });
          removedMessage = message;
        }

        if (message) {
          resolvedReports = await ContentReport.findAll({
            where: {
              targetType: "message",
              targetId: report.targetId,
              status: "pending",
              id: { [Op.ne]: report.id },
            },
            transaction,
            lock: transaction.LOCK.UPDATE,
          });

          for (const related of resolvedReports) {
            await related.update(
              {
                status: "reviewed",
                reviewedByUserId: reviewerId,
                reviewedAt,
                resolutionNote:
                  "Resolvida junto com outra denúncia da mesma mensagem.",
              },
              { transaction },
            );
          }
        }
      }

      await this.auditLogService.record(
        {
          actorId: reviewerId,
          action:
            status === "reviewed" ? "report.reviewed" : "report.dismissed",
          targetType: "content_report",
          targetId: report.id,
          metadata: {
            reportTargetType: report.targetType,
            reportTargetId: report.targetId,
            reason: report.reason,
            resolutionNote,
            hideContent: status === "reviewed" ? hideContent : false,
            commentHidden: Boolean(hiddenComment),
            messageRemoved: Boolean(removedMessage),
            alsoResolved: resolvedReports.map((related) => related.id),
          },
        },
        transaction,
      );

      return { report, hiddenComment, removedMessage, resolvedReports };
    });

    const { report, hiddenComment, removedMessage, resolvedReports } = outcome;

    // A mensagem some na hora das telas abertas dos dois participantes.
    if (removedMessage) {
      const conversation = await Conversation.findByPk(
        removedMessage.conversationId,
        { attributes: ["id", "userId", "creatorId"] },
      );

      if (conversation) {
        const payload = {
          conversationId: conversation.id,
          messageId: removedMessage.id,
          deletedAt: removedMessage.deletedAt,
        };

        emitToUser(conversation.userId, "conversation:message-deleted", payload);
        emitToUser(
          conversation.creatorId,
          "conversation:message-deleted",
          payload,
        );
      }
    }

    // Depois do commit: notificação é "melhor esforço" e nunca desfaz a análise.
    await this.notificationService.create({
      recipientId: report.reporterId,
      actorId: reviewerId,
      type: "report_reviewed",
      entityType: "content_report",
      entityId: report.id,
      data: {
        status,
        ...(resolutionNote ? { resolutionNote } : {}),
      },
    });

    // As denúncias resolvidas junto herdam a justificativa da análise.
    for (const related of resolvedReports) {
      await this.notificationService.create({
        recipientId: related.reporterId,
        actorId: reviewerId,
        type: "report_reviewed",
        entityType: "content_report",
        entityId: related.id,
        data: {
          status: "reviewed",
          ...(resolutionNote ? { resolutionNote } : {}),
        },
      });
    }

    if (hiddenComment && hiddenComment.authorId !== reviewerId) {
      await this.notificationService.create({
        recipientId: hiddenComment.authorId,
        actorId: reviewerId,
        type: "comment_hidden",
        entityType: "model_comment",
        entityId: hiddenComment.id,
        data: {
          digitalModelId: hiddenComment.digitalModelId,
          reason: report.reason,
        },
      });
    }

    await report.reload({
      include: [
        {
          model: User,
          as: "reporter",
          attributes: ["id", "name"],
        },
        {
          model: User,
          as: "reviewedBy",
          attributes: ["id", "name"],
        },
      ],
    });

    return {
      report,
      contentHidden: hiddenComment !== null || removedMessage !== null,
      relatedReportsResolved: resolvedReports.length,
    };
  }
}
