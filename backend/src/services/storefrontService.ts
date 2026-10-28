import { AppError } from "../errors/AppError";
import { SellerApplication } from "../models/SellerApplication";
import { User } from "../models/User";
import { storageProvider } from "../providers/StorageProvider/implementations/S3StorageProvider";
import { UploadService } from "./uploadService";

export interface Storefront {
  storeName: string;
  bio: string;
  city: string | null;
  materials: string[];
  avatarKey: string | null;
  avatarUrl: string | null;
  coverKey: string | null;
  coverUrl: string | null;
}

export interface StorefrontUpdate {
  bio?: string;
  city?: string | null;
  materials?: string[];
  // null remove a imagem; texto é a chave devolvida pelo upload.
  avatarKey?: string | null;
  coverKey?: string | null;
}

// A vitrine usa o que o vendedor editou e, onde ele ainda não editou, o que
// veio da solicitação aprovada (que fica como histórico).
export const resolveStorefront = (
  user: User,
  application: SellerApplication,
): Storefront => ({
  storeName: application.storeName ?? user.name,
  bio: user.storefrontBio ?? application.bio ?? "",
  city: user.storefrontCity ?? application.city,
  materials: user.storefrontMaterials ?? application.materials ?? [],
  avatarKey: user.avatarKey,
  avatarUrl: user.avatarKey ? storageProvider.getPublicUrl(user.avatarKey) : null,
  coverKey: user.coverKey,
  coverUrl: user.coverKey ? storageProvider.getPublicUrl(user.coverKey) : null,
});

export class StorefrontService {
  private readonly uploadService = new UploadService();

  private async load(userId: string) {
    const user = await User.findByPk(userId);

    if (!user || !user.sellerAuthorized) {
      throw new AppError("Apenas vendedores têm vitrine.", 403);
    }

    const application = await SellerApplication.findOne({
      where: { userId, status: "approved" },
      order: [["reviewedAt", "DESC"]],
    });

    if (!application) {
      throw new AppError("Solicitação de venda aprovada não encontrada.", 404);
    }

    return { user, application };
  }

  public async get(userId: string): Promise<Storefront> {
    const { user, application } = await this.load(userId);

    return resolveStorefront(user, application);
  }

  public async update(
    userId: string,
    data: StorefrontUpdate,
  ): Promise<Storefront> {
    const { user, application } = await this.load(userId);
    const values: Partial<User> = {};

    if (data.bio !== undefined) values.storefrontBio = data.bio;
    if (data.city !== undefined) values.storefrontCity = data.city;
    if (data.materials !== undefined) values.storefrontMaterials = data.materials;

    const replaced: string[] = [];

    for (const [field, kind, current] of [
      ["avatarKey", "avatar", user.avatarKey],
      ["coverKey", "cover", user.coverKey],
    ] as const) {
      const next = data[field];

      if (next === undefined || next === current) continue;

      if (next !== null) {
        await this.uploadService.assertOwned(userId, next, kind);
      }

      values[field] = next;
      if (current) replaced.push(current);
    }

    await user.update(values);

    // Imagem trocada ou removida: apaga a antiga (o arquivo é público).
    await Promise.all(
      replaced.map((fileKey) =>
        storageProvider.deleteFile(fileKey).catch(() => undefined),
      ),
    );

    return resolveStorefront(user, application);
  }
}
