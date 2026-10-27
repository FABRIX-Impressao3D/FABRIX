export type Storefront = {
  storeName: string;
  bio: string;
  city: string | null;
  materials: string[];
  avatarKey: string | null;
  avatarUrl: string | null;
  coverKey: string | null;
  coverUrl: string | null;
};

export type StorefrontUpdate = {
  bio?: string;
  city?: string | null;
  materials?: string[];
  // null remove a imagem; texto é a fileKey devolvida pelo upload.
  avatarKey?: string | null;
  coverKey?: string | null;
};

export type UploadedImage = { fileKey: string; url: string };
