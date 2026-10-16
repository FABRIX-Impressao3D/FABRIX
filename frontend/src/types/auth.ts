export type User = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  cpf?: string | null;
  newsletter?: boolean;
  sellerAuthorized: boolean;
  isAdmin: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AuthTokens = {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
};

export type LoginReponse = AuthTokens & { user: User };
