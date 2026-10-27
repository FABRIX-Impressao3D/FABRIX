export type CreatorProfile = {
  id: string;
  name: string;
  storeName: string;
  bio: string;
  portfolioUrl: string | null;
  joinedAt: string | null;
  city: string | null;
  materials: string[];
  capacity: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  followersCount: number;
  followingCount: number;
  modelsCount: number;
};

export type FollowState = { followersCount: number; following: boolean };

export type ConnectionDirection = "followers" | "following";

export type Connection = {
  id: string;
  name: string;
  storeName: string | null;
  isCreator: boolean;
  followersCount: number;
  followedByMe: boolean;
  followedAt: string;
};

export type CreatorSuggestion = {
  id: string;
  storeName: string;
  followersCount: number;
  modelsCount: number;
};
