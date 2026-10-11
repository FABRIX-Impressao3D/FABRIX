export type User = {
  id: string;
  name: string;
  email: string;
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
