import type { CategorySummary } from "./catalog";

export type CartItem = {
  id: string;
  digitalModel: {
    id: string;
    title: string;
    priceCents: number;
    thumbnailUrl: string | null;
    seller: { id: string; name: string };
    categories: CategorySummary[];
  };
  createdAt: string;
};

export type Cart = {
  id: string;
  userId: string;
  itemCount: number;
  totalPriceCents: number;
  items: CartItem[];
  createdAt: string;
  updatedAt: string;
};
