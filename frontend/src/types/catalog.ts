export type SortOption = "newest" | "oldest" | "price_asc" | "price_desc";

export type CategorySummary = {
  id: string;
  name: string;
  slug: string;
};

export type Category = CategorySummary & {
  createdAt: string;
  updatedAt: string;
};

export type DigitalModel = {
  id: string;
  sellerId: string;
  seller: { id: string; name: string } | null;
  title: string;
  description: string;
  priceCents: number;
  thumbnailUrl: string | null;
  status: string;
  categories: CategorySummary[];
  fileFormat?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Pagination = {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
};

export type ModelsPage = {
  items: DigitalModel[];
  pagination: Pagination;
};

export type ModelsQuery = {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: SortOption;
  page?: number;
  limit?: number;
};

export type Creator = {
  id: string;
  name: string;
  followersCount: number;
};

export type InteractionState = {
  likesCount: number;
  liked: boolean;
  favorited: boolean;
};
