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
  followersCount: number;
  followingCount: number;
  modelsCount: number;
};

export type FollowState = { followersCount: number; following: boolean };
