import { Op, QueryTypes, UniqueConstraintError } from "sequelize";
import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import {
  PortfolioFile,
  SellerApplication,
  SellerApplicationStatus,
} from "../models/SellerApplication";
import {
  SellerApplicationEvent,
  SellerApplicationEventType,
} from "../models/SellerApplicationEvent";
import { User } from "../models/User";
import { BaseService } from "./baseService";
import { AuditLogService } from "./auditLogService";
import { NotificationService } from "./notificationService";
import { UploadService } from "./uploadService";

export const MAX_PORTFOLIO_FILES = 5;

// Todos opcionais: o rascunho pode ser parcial. null limpa o campo.
export interface ApplicationData {
  storeName?: string | null;
  bio?: string | null;
  portfolioUrl?: string | null;
  document?: string | null;
  city?: string | null;
  experience?: string | null;
  materials?: string[] | null;
  capacity?: string | null;
  portfolioFileKeys?: string[];
}

const REQUIRED_TO_SUBMIT: Array<[keyof SellerApplication, string]> = [
  ["storeName", "nome da loja"],
  ["bio", "apresentação da loja"],
  ["document", "CPF ou CNPJ"],
  ["city", "cidade"],
];

const fullInclude = [
  {
    model: User,
    as: "user",
    attributes: ["id", "name", "email", "sellerAuthorized"],
  },
  { model: SellerApplicationEvent, as: "events" },
];

export class SellerApplicationService extends BaseService<SellerApplication> {
  private readonly auditLogService = new AuditLogService();
  private readonly uploadService = new UploadService();
  private readonly notificationService = new NotificationService();

  constructor() {
    super(SellerApplication);
  }

  private async getFull(id: string): Promise<SellerApplication> {
    const application = await this.model.findByPk(id, {
      include: fullInclude,
      order: [[{ model: SellerApplicationEvent, as: "events" }, "createdAt", "ASC"]],
    });

    if (!application) {
      throw new AppError("Solicitação de vendedor não encontrada.", 404);
    }

    return application;
  }

  private async assertCanApply(userId: string): Promise<void> {
    const user = await User.findByPk(userId);

    if (!user) {
      throw new AppError("Usuário não encontrado.", 404);
    }

    if (user.sellerAuthorized) {
      throw new AppError("Você já é um vendedor autorizado no FABRIX.", 400);
    }

    const pending = await this.model.findOne({
      where: { userId, status: "pending" },
    });

    if (pending) {
      throw new AppError(
        "Você já possui uma solicitação pendente de análise.",
        400,
      );
    }
  }

  // Os metadados vêm do registro do upload (feito pelo servidor), não do
  // cliente; e o arquivo precisa ser do próprio usuário.
  private async resolveFiles(
    userId: string,
    fileKeys: string[],
  ): Promise<PortfolioFile[]> {
    const unique = [...new Set(fileKeys)];

    if (unique.length > MAX_PORTFOLIO_FILES) {
      throw new AppError(
        `Envie no máximo ${MAX_PORTFOLIO_FILES} arquivos de portfólio.`,
        400,
      );
    }

    const files: PortfolioFile[] = [];

    for (const fileKey of unique) {
      const upload = await this.uploadService.assertOwned(
        userId,
        fileKey,
        "portfolio",
      );

      files.push({
        fileKey: upload.fileKey,
        originalName: upload.originalName,
        contentType: upload.contentType,
        sizeBytes: upload.sizeBytes,
      });
    }

    return files;
  }

  // Salva ("salvar e continuar depois"): cria o rascunho do usuário ou
  // atualiza o que já existe, só nos campos enviados.
  public async saveDraft(
    userId: string,
    data: ApplicationData,
  ): Promise<SellerApplication> {
    await this.assertCanApply(userId);

    const values: Partial<SellerApplication> = {};

    if (data.storeName !== undefined) values.storeName = data.storeName;
    if (data.bio !== undefined) values.bio = data.bio;
    if (data.portfolioUrl !== undefined) values.portfolioUrl = data.portfolioUrl;
    if (data.document !== undefined) values.document = data.document;
    if (data.city !== undefined) values.city = data.city;
    if (data.experience !== undefined) values.experience = data.experience;
    if (data.materials !== undefined) values.materials = data.materials;
    if (data.capacity !== undefined) values.capacity = data.capacity;

    if (data.portfolioFileKeys !== undefined) {
      values.portfolioFiles = await this.resolveFiles(
        userId,
        data.portfolioFileKeys,
      );
    }

    const save = async () => {
      const draft = await this.model.findOne({
        where: { userId, status: "draft" },
      });

      return draft
        ? draft.update(values)
        : this.model.create({ userId, status: "draft", ...values });
    };

    let draft: SellerApplication;

    try {
      draft = await save();
    } catch (error) {
      // Dois "salvar" ao mesmo tempo: o segundo encontra o rascunho do primeiro.
      if (error instanceof UniqueConstraintError) {
        draft = await save();
      } else {
        throw error;
      }
    }

    return this.getFull(draft.id);
  }

  public async submit(userId: string, id: string): Promise<SellerApplication> {
    await sequelize.transaction(async (transaction) => {
      const draft = await this.model.findOne({
        where: { id, userId, status: "draft" },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!draft) {
        throw new AppError("Rascunho da solicitação não encontrado.", 404);
      }

      const user = await User.findByPk(userId, { transaction });

      if (user?.sellerAuthorized) {
        throw new AppError("Você já é um vendedor autorizado no FABRIX.", 400);
      }

      const pending = await this.model.findOne({
        where: { userId, status: "pending" },
        transaction,
      });

      if (pending) {
        throw new AppError(
          "Você já possui uma solicitação pendente de análise.",
          400,
        );
      }

      const missing = REQUIRED_TO_SUBMIT.filter(([field]) => {
        const value = draft[field];
        return typeof value !== "string" || !value.trim();
      }).map(([, label]) => label);

      if (missing.length > 0) {
        throw new AppError(
          `Preencha os campos obrigatórios: ${missing.join(", ")}.`,
          400,
        );
      }

      const [row] = await sequelize.query<{ n: string }>(
        "SELECT nextval('seller_application_protocol_seq') AS n",
        { type: QueryTypes.SELECT, transaction },
      );
      const protocol = `SV-${new Date().getFullYear()}-${String(row.n).padStart(6, "0")}`;

      // Já foi reprovado antes? Então é um reenvio.
      const previous = await this.model.findOne({
        where: { userId, status: "rejected" },
        order: [["submittedAt", "DESC"]],
        transaction,
      });

      await draft.update(
        {
          status: "pending",
          protocol,
          submittedAt: new Date(),
          rejectionReason: null,
        },
        { transaction },
      );

      await this.addEvent(
        draft.id,
        previous ? "resubmitted" : "submitted",
        userId,
        previous?.protocol ? `Reenvio da solicitação ${previous.protocol}.` : null,
        transaction,
      );
    });

    return this.getFull(id);
  }

  private async addEvent(
    applicationId: string,
    type: SellerApplicationEventType,
    actorId: string | null,
    note: string | null,
    transaction?: import("sequelize").Transaction,
  ) {
    return SellerApplicationEvent.create(
      { applicationId, type, actorId, note },
      { transaction },
    );
  }

  // Compatibilidade com o fluxo antigo (um único POST): salva e envia.
  public async create(
    userId: string,
    data: ApplicationData,
  ): Promise<SellerApplication> {
    const draft = await this.saveDraft(userId, data);

    return this.submit(userId, draft.id);
  }

  public async getMine(userId: string): Promise<SellerApplication[]> {
    return this.model.findAll({
      where: { userId },
      include: [{ model: SellerApplicationEvent, as: "events" }],
      order: [
        ["createdAt", "DESC"],
        [{ model: SellerApplicationEvent, as: "events" }, "createdAt", "ASC"],
      ],
    });
  }

  // Rascunhos são do usuário: a fila do admin só tem o que foi enviado.
  public async getAllApplications(
    status?: SellerApplicationStatus,
  ): Promise<SellerApplication[]> {
    return this.model.findAll({
      where: status && status !== "draft" ? { status } : { status: { [Op.ne]: "draft" } },
      include: fullInclude,
      order: [
        ["createdAt", "DESC"],
        [{ model: SellerApplicationEvent, as: "events" }, "createdAt", "ASC"],
      ],
    });
  }

  public async getByIdWithUser(id: string): Promise<SellerApplication> {
    const application = await this.getFull(id);

    if (application.status === "draft") {
      throw new AppError("Solicitação de vendedor não encontrada.", 404);
    }

    return application;
  }

  // Marca "Em análise": a solicitação continua pending, mas ganha um evento
  // com horário para a linha do tempo. Idempotente.
  public async startReview(
    id: string,
    adminId: string,
  ): Promise<SellerApplication> {
    await sequelize.transaction(async (transaction) => {
      const application = await this.model.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!application || application.status === "draft") {
        throw new AppError("Solicitação não encontrada.", 404);
      }

      if (application.status !== "pending") {
        throw new AppError(
          "Só solicitações pendentes podem entrar em análise.",
          400,
        );
      }

      const already = await SellerApplicationEvent.findOne({
        where: { applicationId: id, type: "under_review" },
        transaction,
      });

      if (!already) {
        await this.addEvent(id, "under_review", adminId, null, transaction);
        await this.auditLogService.record(
          {
            actorId: adminId,
            action: "seller_application.review_started",
            targetType: "seller_application",
            targetId: id,
            metadata: { protocol: application.protocol },
          },
          transaction,
        );
      }
    });

    return this.getFull(id);
  }

  public async approve(id: string, adminId: string): Promise<SellerApplication> {
    await sequelize.transaction(async (transaction) => {
      const application = await this.model.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!application || application.status === "draft") {
        throw new AppError("Solicitação não encontrada.", 404);
      }

      if (application.status === "approved") {
        throw new AppError("Esta solicitação já foi aprovada.", 400);
      }

      const user = await User.findByPk(application.userId, { transaction });
      if (!user) {
        throw new AppError("Usuário associado não encontrado.", 404);
      }

      await application.update(
        { status: "approved", reviewedAt: new Date(), rejectionReason: null },
        { transaction },
      );

      await user.update({ sellerAuthorized: true }, { transaction });

      await this.addEvent(id, "approved", adminId, null, transaction);
      await this.auditLogService.record(
        {
          actorId: adminId,
          action: "seller_application.approved",
          targetType: "seller_application",
          targetId: id,
          metadata: { protocol: application.protocol, userId: user.id },
        },
        transaction,
      );
    });

    const application = await this.getFull(id);

    // Depois do commit: a notificação é efeito colateral e nunca desfaz a decisão.
    await this.notificationService.create({
      recipientId: application.userId,
      actorId: adminId,
      type: "seller_application_approved",
      entityType: "seller_application",
      entityId: application.id,
      data: { protocol: application.protocol },
    });

    return application;
  }

  public async reject(
    id: string,
    adminId: string,
    rejectionReason?: string | null,
  ): Promise<SellerApplication> {
    const reason = rejectionReason ? rejectionReason.trim() : null;

    await sequelize.transaction(async (transaction) => {
      const application = await this.model.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!application || application.status === "draft") {
        throw new AppError("Solicitação não encontrada.", 404);
      }

      if (application.status === "approved") {
        throw new AppError(
          "Não é possível rejeitar uma solicitação que já foi aprovada.",
          400,
        );
      }

      await application.update(
        { status: "rejected", rejectionReason: reason, reviewedAt: new Date() },
        { transaction },
      );

      await this.addEvent(id, "rejected", adminId, reason, transaction);
      await this.auditLogService.record(
        {
          actorId: adminId,
          action: "seller_application.rejected",
          targetType: "seller_application",
          targetId: id,
          metadata: { protocol: application.protocol, reason },
        },
        transaction,
      );
    });

    const application = await this.getFull(id);

    await this.notificationService.create({
      recipientId: application.userId,
      actorId: adminId,
      type: "seller_application_rejected",
      entityType: "seller_application",
      entityId: application.id,
      data: { protocol: application.protocol, rejectionReason: reason },
    });

    return application;
  }
}
