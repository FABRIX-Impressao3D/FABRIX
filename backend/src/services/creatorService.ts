import { QueryTypes } from "sequelize";
import { AppError } from "../errors/AppError";
import { CreatorFollow } from "../models/CreatorFollow";
import { DigitalModel } from "../models/DigitalModel";
import { SellerApplication } from "../models/SellerApplication";
import { User } from "../models/User";
import { sequelize } from "../config/database";
import { resolveStorefront } from "./storefrontService";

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
  avatarUrl: string | null;
  coverUrl: string | null;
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
      attributes: [
        "id",
        "name",
        "storefrontBio",
        "storefrontCity",
        "storefrontMaterials",
        "avatarKey",
        "coverKey",
      ],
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
    const storefront = resolveStorefront(user, application);

    return {
      id: user.id,
      name: user.name,
      storeName: storefront.storeName,
      bio: storefront.bio,
      portfolioUrl: application.portfolioUrl,
      joinedAt: application.reviewedAt,
      city: storefront.city,
      materials: storefront.materials,
      capacity: application.capacity,
      avatarUrl: storefront.avatarUrl,
      coverUrl: storefront.coverUrl,
      followersCount,
      followingCount,
      modelsCount,
    };
  }

  public async getSuggestions(viewerId: string | null, limit: number) {
    return sequelize.query<{
      id: string;
      storeName: string;
      followersCount: number;
      modelsCount: number;
    }>(
      `SELECT u.id,
              sa.store_name AS "storeName",
              (SELECT COUNT(*)::int FROM creator_follows f
                WHERE f.creator_id = u.id) AS "followersCount",
              (SELECT COUNT(*)::int FROM digital_models dm
                WHERE dm.seller_id = u.id AND dm.status = 'published') AS "modelsCount"
         FROM users u
         JOIN LATERAL (
           SELECT store_name FROM seller_applications
            WHERE user_id = u.id AND status = 'approved'
            ORDER BY reviewed_at DESC NULLS LAST
            LIMIT 1
         ) sa ON true
        WHERE u.seller_authorized = true
          AND EXISTS (SELECT 1 FROM digital_models dm
                       WHERE dm.seller_id = u.id AND dm.status = 'published')
          AND (:viewerId::uuid IS NULL OR (
                u.id <> :viewerId
                AND NOT EXISTS (SELECT 1 FROM creator_follows f
                                 WHERE f.follower_id = :viewerId
                                   AND f.creator_id = u.id)))
        ORDER BY "followersCount" DESC, "modelsCount" DESC, u.created_at DESC
        LIMIT :limit`,
      { replacements: { viewerId, limit }, type: QueryTypes.SELECT },
    );
  }
}
