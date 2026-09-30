import { AppError } from "../errors/AppError";
import { BaseService } from "./baseService";
import {
  SellerApplication,
  SellerApplicationStatus,
} from "../models/SellerApplication";
import { User } from "../models/User";
import { sequelize } from "../config/database";

export interface CreateSellerApplicationData {
  storeName: string;
  bio: string;
  portfolioUrl?: string | null;
}

export class SellerApplicationService extends BaseService<SellerApplication> {
  constructor() {
    super(SellerApplication);
  }

  public async create(
    userId: string,
    data: CreateSellerApplicationData,
  ): Promise<SellerApplication> {
    const user = await User.findByPk(userId);
    if (!user) {
      throw new AppError("Usuário não encontrado.", 404);
    }

    if (user.sellerAuthorized) {
      throw new AppError(
        "Você já é um vendedor autorizado no FABRIX.",
        400,
      );
    }

    const pendingApplication = await this.model.findOne({
      where: {
        userId,
        status: "pending",
      },
    });

    if (pendingApplication) {
      throw new AppError(
        "Você já possui uma solicitação pendente de análise.",
        400,
      );
    }

    if (!data.storeName || !data.storeName.trim()) {
      throw new AppError("O nome da loja ou marca é obrigatório.", 400);
    }

    if (!data.bio || !data.bio.trim()) {
      throw new AppError("A descrição/biografia é obrigatória.", 400);
    }

    const application = await this.model.create({
      userId,
      storeName: data.storeName.trim(),
      bio: data.bio.trim(),
      portfolioUrl: data.portfolioUrl ? data.portfolioUrl.trim() : null,
      status: "pending",
    });

    await application.reload({
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email", "sellerAuthorized"],
        },
      ],
    });

    return application;
  }

  public async getMine(userId: string): Promise<SellerApplication[]> {
    return this.model.findAll({
      where: { userId },
      order: [["createdAt", "DESC"]],
    });
  }

  public async getAllApplications(
    status?: SellerApplicationStatus,
  ): Promise<SellerApplication[]> {
    const where: Record<string, unknown> = {};
    if (status) {
      where.status = status;
    }

    return this.model.findAll({
      where,
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email", "sellerAuthorized"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });
  }

  public async getByIdWithUser(id: string): Promise<SellerApplication> {
    const application = await this.model.findByPk(id, {
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email", "sellerAuthorized"],
        },
      ],
    });

    if (!application) {
      throw new AppError("Solicitação de vendedor não encontrada.", 404);
    }

    return application;
  }

  public async approve(id: string): Promise<SellerApplication> {
    return sequelize.transaction(async (transaction) => {
      const application = await this.model.findByPk(id, { transaction });

      if (!application) {
        throw new AppError("Solicitação não encontrada.", 404);
      }

      if (application.status === "approved") {
        throw new AppError("Esta solicitação já foi aprovada.", 400);
      }

      const user = await User.findByPk(application.userId, { transaction });
      if (!user) {
        throw new AppError("Usuário associado não encontrado.", 404);
      }

      // 1. Atualizar status da solicitação
      await application.update(
        {
          status: "approved",
          reviewedAt: new Date(),
          rejectionReason: null,
        },
        { transaction },
      );

      // 2. Conceder a autorização de vendedor ao usuário
      await user.update(
        {
          sellerAuthorized: true,
        },
        { transaction },
      );

      await application.reload({
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "name", "email", "sellerAuthorized"],
          },
        ],
        transaction,
      });

      return application;
    });
  }

  public async reject(
    id: string,
    rejectionReason?: string | null,
  ): Promise<SellerApplication> {
    const application = await this.model.findByPk(id);

    if (!application) {
      throw new AppError("Solicitação não encontrada.", 404);
    }

    if (application.status === "approved") {
      throw new AppError(
        "Não é possível rejeitar uma solicitação que já foi aprovada.",
        400,
      );
    }

    await application.update({
      status: "rejected",
      rejectionReason: rejectionReason ? rejectionReason.trim() : null,
      reviewedAt: new Date(),
    });

    await application.reload({
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email", "sellerAuthorized"],
        },
      ],
    });

    return application;
  }
}
