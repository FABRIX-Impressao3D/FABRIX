import { AppError } from "../errors/AppError";
import { CreatorFollow } from "../models/CreatorFollow";
import { DigitalModel } from "../models/DigitalModel";
import { SellerApplication } from "../models/SellerApplication";
import { User } from "../models/User";

export interface CreatorProfile {
  id: string;
  name: string;
  storeName: string;
  bio: string;
  portfolioUrl: string | null;
  joinedAt: Date | null;
  city: string | null;
  materials: string[];
  capacity: string | null;
  followersCount: number;
  followingCount: number;
  modelsCount: number;
}

export class CreatorService {
  public async getPublicProfile(userId: string): Promise<CreatorProfile> {
    const user = await User.findOne({
      where: {
        id: userId,
        sellerAuthorized: true,
      },
      attributes: ["id", "name"],
    });

    if (!user) {
      throw new AppError("Criador não encontrado.", 404);
    }

    const application = await SellerApplication.findOne({
      where: {
        userId,
        status: "approved",
      },
      order: [["reviewedAt", "DESC"]],
    });

    if (!application) {
      throw new AppError("Criador não encontrado.", 404);
    }

    const [followersCount, followingCount, modelsCount] = await Promise.all([
      CreatorFollow.count({ where: { creatorId: user.id } }),
      CreatorFollow.count({ where: { followerId: user.id } }),
      DigitalModel.count({ where: { sellerId: user.id, status: "published" } }),
    ]);

    // Só dados de vitrine: o documento (CPF/CNPJ) da solicitação nunca sai.
    return {
      id: user.id,
      name: user.name,
      storeName: application.storeName ?? user.name,
      bio: application.bio ?? "",
      portfolioUrl: application.portfolioUrl,
      joinedAt: application.reviewedAt,
      city: application.city,
      materials: application.materials ?? [],
      capacity: application.capacity,
      followersCount,
      followingCount,
      modelsCount,
    };
  }
}
