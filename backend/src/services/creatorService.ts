import { AppError } from "../errors/AppError";
import { CreatorFollow } from "../models/CreatorFollow";
import { SellerApplication } from "../models/SellerApplication";
import { User } from "../models/User";

export interface CreatorProfile {
  id: string;
  name: string;
  storeName: string;
  bio: string;
  portfolioUrl: string | null;
  joinedAt: Date | null;
  followersCount: number;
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

    const followersCount = await CreatorFollow.count({
      where: { creatorId: user.id },
    });

    return {
      id: user.id,
      name: user.name,
      // Aprovada ⇒ foi enviada completa; o fallback só cobre dados antigos.
      storeName: application.storeName ?? user.name,
      bio: application.bio ?? "",
      portfolioUrl: application.portfolioUrl,
      joinedAt: application.reviewedAt,
      followersCount,
    };
  }
}
