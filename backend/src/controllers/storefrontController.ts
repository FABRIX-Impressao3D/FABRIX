import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import {
  StorefrontService,
  type StorefrontUpdate,
} from "../services/storefrontService";
import { optionalTrimmedString, requireTrimmedString } from "../validation/input";

const MAX_MATERIALS = 10;
const MAX_MATERIAL_LENGTH = 40;

const parseMaterials = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    throw new AppError("Os materiais devem ser uma lista de textos.", 400);
  }

  const materials = [
    ...new Set(
      value.map((item) => {
        if (typeof item !== "string") {
          throw new AppError("Os materiais devem ser uma lista de textos.", 400);
        }

        return item.trim();
      }),
    ),
  ].filter(Boolean);

  if (
    materials.length > MAX_MATERIALS ||
    materials.some((item) => item.length > MAX_MATERIAL_LENGTH)
  ) {
    throw new AppError(
      `Informe até ${MAX_MATERIALS} materiais, com no máximo ${MAX_MATERIAL_LENGTH} caracteres cada.`,
      400,
    );
  }

  return materials;
};

const parseImageKey = (value: unknown, message: string): string | null => {
  if (value === null) return null;

  return requireTrimmedString(value, message);
};

export class StorefrontController {
  private readonly storefrontService = new StorefrontService();

  private getUserId(req: AuthenticatedRequest): string {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    return req.userId;
  }

  public get = async (req: AuthenticatedRequest, res: Response) => {
    const data = await this.storefrontService.get(this.getUserId(req));

    return res.status(200).json({ data });
  };

  public update = async (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const update: StorefrontUpdate = {};

    if (body.bio !== undefined) {
      const bio = requireTrimmedString(
        body.bio,
        "Informe a apresentação da loja.",
      );

      if (bio.length > 2000) {
        throw new AppError("A apresentação pode ter no máximo 2000 caracteres.", 400);
      }

      update.bio = bio;
    }

    if (body.city !== undefined) {
      update.city = optionalTrimmedString(
        body.city,
        100,
        "A cidade pode ter no máximo 100 caracteres.",
      );
    }

    if (body.materials !== undefined) {
      update.materials = parseMaterials(body.materials);
    }

    if (body.avatarKey !== undefined) {
      update.avatarKey = parseImageKey(body.avatarKey, "Avatar inválido.");
    }

    if (body.coverKey !== undefined) {
      update.coverKey = parseImageKey(body.coverKey, "Capa inválida.");
    }

    const data = await this.storefrontService.update(
      this.getUserId(req),
      update,
    );

    return res.status(200).json({ data });
  };
}
