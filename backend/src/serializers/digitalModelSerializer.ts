import { Category } from "../models/Category";
import { DigitalModel } from "../models/DigitalModel";
import { User } from "../models/User";
import { ModelSocialSummary } from "../services/modelInteractionService";

export const serializePublicDigitalModel = (
  model: DigitalModel,
  social?: ModelSocialSummary,
) => {
  const categories = model.get("categories") as Category[] | undefined;
  const seller = model.get("seller") as User | undefined;
  const fileFormat = model.fileKey.includes(".")
    ? model.fileKey.split(".").pop()!.toUpperCase()
    : null;

  return {
    id: model.id,
    sellerId: model.sellerId,
    seller: seller ? { id: seller.id, name: seller.name } : null,
    title: model.title,
    description: model.description,
    priceCents: model.priceCents,
    thumbnailUrl: model.thumbnailUrl,
    status: model.status,
    categories:
      categories?.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
      })) ?? [],
    fileFormat: fileFormat,
    createdAt: model.createdAt,
    updatedAt: model.updatedAt,
    ...(social ?? {}),
  };
};

export const serializeSellerDigitalModel = (model: DigitalModel) => ({
  ...serializePublicDigitalModel(model),
  fileKey: model.fileKey,
  reviewNote: model.reviewNote,
  reviewedAt: model.reviewedAt,
});
