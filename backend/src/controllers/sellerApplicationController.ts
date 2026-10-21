import { Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import {
  ApplicationData,
  MAX_PORTFOLIO_FILES,
  SellerApplicationService,
} from "../services/sellerApplicationService";
import {
  SellerApplication,
  SellerApplicationStatus,
} from "../models/SellerApplication";
import { SellerApplicationEvent } from "../models/SellerApplicationEvent";
import { User } from "../models/User";
import { storageProvider } from "../providers/StorageProvider/implementations/S3StorageProvider";
import {
  requireDocument,
  requireOptionalUrl,
  requireStringArray,
  requireTrimmedString,
  requireUuid,
} from "../validation/input";

const validStatuses: SellerApplicationStatus[] = [
  "draft",
  "pending",
  "approved",
  "rejected",
];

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
    return requireUuid(id, "Identificador inválido.");
  }

  // withDownloadUrls: só para o dono e o admin, e em respostas de uma
  // solicitação (URL assinada de 15 min); a lista do admin leva só os metadados.
  private async serialize(
    application: SellerApplication,
    withDownloadUrls = false,
  ) {
    const user = application.get("user") as User | undefined;
    const events = application.get("events") as
      | SellerApplicationEvent[]
      | undefined;

    const files = await Promise.all(
      (application.portfolioFiles ?? []).map(async (file) => ({
        fileKey: file.fileKey,
        originalName: file.originalName,
        contentType: file.contentType,
        sizeBytes: file.sizeBytes,
        ...(withDownloadUrls && {
          downloadUrl: await storageProvider.getDownloadUrl(
            file.fileKey,
            900,
            file.originalName,
          ),
        }),
      })),
    );

    return {
      id: application.id,
      userId: application.userId,
      protocol: application.protocol,
      storeName: application.storeName,
      bio: application.bio,
      portfolioUrl: application.portfolioUrl,
      document: application.document,
      city: application.city,
      experience: application.experience,
      materials: application.materials ?? [],
      capacity: application.capacity,
      portfolioFiles: files,
      status: application.status,
      rejectionReason: application.rejectionReason,
      submittedAt: application.submittedAt,
      reviewedAt: application.reviewedAt,
      events: (events ?? []).map((event) => ({
        id: event.id,
        type: event.type,
        note: event.note,
        createdAt: event.createdAt,
      })),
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

  // Texto opcional: ausente = não mexe; ""/null = limpa; senão valida o tamanho.
  private optionalText(
    value: unknown,
    max: number,
    message: string,
  ): string | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;

    if (typeof value !== "string" || value.length > max * 2) {
      throw new AppError(message, 400);
    }

    const text = value.trim();

    if (text.length > max) {
      throw new AppError(message, 400);
    }

    return text || null;
  }

  private parseBody(body: Record<string, unknown>): ApplicationData {
    const data: ApplicationData = {};

    data.storeName = this.optionalText(
      body.storeName,
      100,
      "O nome da loja ou marca pode ter no máximo 100 caracteres.",
    );
    data.bio = this.optionalText(
      body.bio,
      2000,
      "A apresentação pode ter no máximo 2000 caracteres.",
    );
    data.city = this.optionalText(
      body.city,
      100,
      "A cidade pode ter no máximo 100 caracteres.",
    );
    data.experience = this.optionalText(
      body.experience,
      2000,
      "A experiência pode ter no máximo 2000 caracteres.",
    );
    data.capacity = this.optionalText(
      body.capacity,
      200,
      "A capacidade pode ter no máximo 200 caracteres.",
    );

    if (body.portfolioUrl !== undefined) {
      const url = this.optionalText(
        body.portfolioUrl,
        255,
        "A URL do portfólio pode ter no máximo 255 caracteres.",
      );
      data.portfolioUrl = url
        ? requireOptionalUrl(url, "A URL do portfólio deve ser HTTP ou HTTPS.")
        : null;
    }

    if (body.document !== undefined) {
      const raw = this.optionalText(body.document, 30, "Informe um CPF ou CNPJ válido.");
      data.document = raw
        ? requireDocument(raw, "Informe um CPF ou CNPJ válido.")
        : null;
    }

    if (body.materials !== undefined) {
      if (body.materials === null) {
        data.materials = null;
      } else {
        const materials = [
          ...new Set(
            requireStringArray(
              body.materials,
              "Os materiais devem ser uma lista de textos.",
            ),
          ),
        ];

        if (materials.length > 10 || materials.some((item) => item.length > 40)) {
          throw new AppError(
            "Informe até 10 materiais, com até 40 caracteres cada.",
            400,
          );
        }

        data.materials = materials;
      }
    }

    if (body.portfolioFileKeys !== undefined) {
      const keys = requireStringArray(
        body.portfolioFileKeys,
        "A lista de arquivos do portfólio é inválida.",
      );

      if (keys.length > MAX_PORTFOLIO_FILES) {
        throw new AppError(
          `Envie no máximo ${MAX_PORTFOLIO_FILES} arquivos de portfólio.`,
          400,
        );
      }

      data.portfolioFileKeys = keys;
    }

    // undefined não deve sobrescrever nada no serviço.
    return Object.fromEntries(
      Object.entries(data).filter(([, value]) => value !== undefined),
    ) as ApplicationData;
  }

  // Fluxo antigo: um único POST que já envia. Exige o que o envio exige.
  public create = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);

    requireTrimmedString(
      req.body?.storeName,
      "O nome da loja ou marca é obrigatório.",
    );
    requireTrimmedString(
      req.body?.bio,
      "A biografia ou experiência é obrigatória.",
    );

    const application = await this.sellerApplicationService.create(
      userId,
      this.parseBody(req.body),
    );

    return res.status(201).json({
      data: await this.serialize(application, true),
    });
  };

  // "Salvar e continuar depois": cria ou atualiza o rascunho do usuário.
  public saveDraft = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);

    const application = await this.sellerApplicationService.saveDraft(
      userId,
      this.parseBody(req.body ?? {}),
    );

    return res.status(200).json({
      data: await this.serialize(application, true),
    });
  };

  public submit = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const id = this.getId(req);

    const application = await this.sellerApplicationService.submit(userId, id);

    return res.status(200).json({
      data: await this.serialize(application, true),
    });
  };

  public getMine = async (req: AuthenticatedRequest, res: Response) => {
    const userId = this.getUserId(req);
    const applications = await this.sellerApplicationService.getMine(userId);

    return res.status(200).json({
      data: await Promise.all(
        applications.map((app) => this.serialize(app, true)),
      ),
    });
  };

  public getAll = async (req: AuthenticatedRequest, res: Response) => {
    const { status } = req.query;

    const filterStatus =
      typeof status === "string" &&
      validStatuses.includes(status as SellerApplicationStatus)
        ? (status as SellerApplicationStatus)
        : undefined;

    const applications =
      await this.sellerApplicationService.getAllApplications(filterStatus);

    return res.status(200).json({
      data: await Promise.all(applications.map((app) => this.serialize(app))),
    });
  };

  public getById = async (req: AuthenticatedRequest, res: Response) => {
    const id = this.getId(req);
    const application =
      await this.sellerApplicationService.getByIdWithUser(id);

    return res.status(200).json({
      data: await this.serialize(application, true),
    });
  };

  public startReview = async (req: AuthenticatedRequest, res: Response) => {
    const id = this.getId(req);
    const application = await this.sellerApplicationService.startReview(
      id,
      this.getUserId(req),
    );

    return res.status(200).json({
      data: await this.serialize(application, true),
    });
  };

  public approve = async (req: AuthenticatedRequest, res: Response) => {
    const id = this.getId(req);
    const application = await this.sellerApplicationService.approve(
      id,
      this.getUserId(req),
    );

    return res.status(200).json({
      data: await this.serialize(application, true),
    });
  };

  public reject = async (req: AuthenticatedRequest, res: Response) => {
    const id = this.getId(req);
    const { rejectionReason } = req.body ?? {};

    const application = await this.sellerApplicationService.reject(
      id,
      this.getUserId(req),
      typeof rejectionReason === "string" ? rejectionReason : null,
    );

    return res.status(200).json({
      data: await this.serialize(application, true),
    });
  };
}
