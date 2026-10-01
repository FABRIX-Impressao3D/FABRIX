import { Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { SellerApplicationService } from "../services/sellerApplicationService";
import {
  SellerApplication,
  SellerApplicationStatus,
} from "../models/SellerApplication";
import { User } from "../models/User";
import {
  requireOptionalUrl,
  requireTrimmedString,
} from "../validation/input";

export class SellerApplicationController {
  private readonly sellerApplicationService: SellerApplicationService;

  constructor() {
    this.sellerApplicationService = new SellerApplicationService();
  }

  private getUserId(req: AuthenticatedRequest): string {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }
    return req.userId;
  }

  private getId(req: Request): string {
    const { id } = req.params;
    if (typeof id !== "string" || !id.trim()) {
      throw new AppError("Identificador inválido.", 400);
    }
    return id.trim();
  }

  private serialize(application: SellerApplication) {
    const user = application.get("user") as User | undefined;

    return {
      id: application.id,
      userId: application.userId,
      storeName: application.storeName,
      bio: application.bio,
      portfolioUrl: application.portfolioUrl,
      status: application.status,
      rejectionReason: application.rejectionReason,
      reviewedAt: application.reviewedAt,
      user: user
        ? {
            id: user.id,
            name: user.name,
            email: user.email,
            sellerAuthorized: user.sellerAuthorized,
          }
        : undefined,
      createdAt: application.createdAt,
      updatedAt: application.updatedAt,
    };
  }

  public create = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const { storeName, bio, portfolioUrl } = req.body;

    const normalizedStoreName = requireTrimmedString(
      storeName,
      "O nome da loja ou marca é obrigatório.",
    );
    if (normalizedStoreName.length > 100) {
      throw new AppError(
        "O nome da loja ou marca pode ter no máximo 100 caracteres.",
        400,
      );
    }

    const normalizedBio = requireTrimmedString(
      bio,
      "A biografia ou experiência é obrigatória.",
    );
    if (normalizedBio.length > 2000) {
      throw new AppError(
        "A biografia ou experiência pode ter no máximo 2000 caracteres.",
        400,
      );
    }

    const application = await this.sellerApplicationService.create(userId, {
      storeName: normalizedStoreName,
      bio: normalizedBio,
      portfolioUrl: requireOptionalUrl(
        portfolioUrl,
        "A URL do portfólio deve ser HTTP ou HTTPS.",
      ),
    });

    return res.status(201).json({
      data: this.serialize(application),
    });
  };

  public getMine = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const applications = await this.sellerApplicationService.getMine(userId);

    return res.status(200).json({
      data: applications.map((app) => this.serialize(app)),
    });
  };

  public getAll = async (req: AuthenticatedRequest, res: Response) => {
    const { status } = req.query;

    const validStatuses: SellerApplicationStatus[] = [
      "pending",
      "approved",
      "rejected",
    ];

    let filterStatus: SellerApplicationStatus | undefined = undefined;
    if (typeof status === "string" && validStatuses.includes(status as SellerApplicationStatus)) {
      filterStatus = status as SellerApplicationStatus;
    }

    const applications =
      await this.sellerApplicationService.getAllApplications(filterStatus);

    return res.status(200).json({
      data: applications.map((app) => this.serialize(app)),
    });
  };

  public getById = async (req: AuthenticatedRequest, res: Response) => {
    const id = this.getId(req);
    const application =
      await this.sellerApplicationService.getByIdWithUser(id);

    return res.status(200).json({
      data: this.serialize(application),
    });
  };

  public approve = async (req: AuthenticatedRequest, res: Response) => {
    const id = this.getId(req);
    const application = await this.sellerApplicationService.approve(id);

    return res.status(200).json({
      data: this.serialize(application),
    });
  };

  public reject = async (req: AuthenticatedRequest, res: Response) => {
    const id = this.getId(req);
    const { rejectionReason } = req.body;

    const application = await this.sellerApplicationService.reject(
      id,
      typeof rejectionReason === "string" ? rejectionReason : null,
    );

    return res.status(200).json({
      data: this.serialize(application),
    });
  };
}
