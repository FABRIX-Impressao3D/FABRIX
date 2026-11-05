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
  previewAvailable?: boolean;
  createdAt: string;
  updatedAt: string;
  // Resumo social (só nas listagens do catálogo). *ByMe só vem com login.
  likesCount?: number;
  favoritesCount?: number;
  commentsCount?: number;
  likedByMe?: boolean;
  favoritedByMe?: boolean;
};

// Link curto (5 min) do arquivo para o visualizador 3D.
export type ModelPreview = {
  format: "stl" | "obj" | "3mf";
  sizeBytes: number;
  dimensionsMm: { x: number; y: number; z: number } | null;
  url: string;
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
  // "popular" só é usado pela Home; o seletor do catálogo usa SortOption.
  sort?: SortOption | "popular";
  page?: number;
  limit?: number;
  following?: boolean;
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
