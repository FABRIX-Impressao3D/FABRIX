import { Category } from "../models/Category";
import { DigitalModel } from "../models/DigitalModel";

export const serializePublicDigitalModel = (model: DigitalModel) => {
  const categories = model.get("categories") as Category[] | undefined;

  return {
    id: model.id,
    sellerId: model.sellerId,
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
    createdAt: model.createdAt,
    updatedAt: model.updatedAt,
  };
};

export const serializeSellerDigitalModel = (model: DigitalModel) => ({
  ...serializePublicDigitalModel(model),
  fileKey: model.fileKey,
  reviewNote: model.reviewNote,
  reviewedAt: model.reviewedAt,
});