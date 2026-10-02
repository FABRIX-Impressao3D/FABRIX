export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "FABRIX API",
    version: "1.0.0",
    description: "API da plataforma FABRIX.",
  },
  servers: [{ url: "/" }],
  tags: [
    { name: "Health", description: "Disponibilidade da API" },
    { name: "Auth", description: "Autenticação" },
    { name: "Users", description: "Usuários" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      Error: {
        type: "object",
        required: ["error", "requestId"],
        properties: {
          error: { type: "string", example: "Erro interno do servidor." },
          requestId: { type: "string", format: "uuid" },
        },
      },
      User: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string", example: "Ana Silva" },
          email: { type: "string", format: "email" },
          sellerAuthorized: { type: "boolean" },
          isAdmin: { type: "boolean" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Verifica se o processo da API está ativo",
        responses: {
          200: { description: "API ativa" },
        },
      },
    },
    "/health/ready": {
      get: {
        tags: ["Health"],
        summary: "Verifica se a API e o banco estão disponíveis",
        responses: {
          200: { description: "API pronta para atender" },
          503: { description: "Banco indisponível" },
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Autentica um usuário",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", format: "email" },
                  password: { type: "string", format: "password" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Autenticação realizada" },
          400: {
            description: "Dados inválidos",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          401: { description: "Credenciais inválidas" },
        },
      },
    },
    "/api/users": {
      post: {
        tags: ["Users"],
        summary: "Cria uma conta",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                  name: { type: "string" },
                  email: { type: "string", format: "email" },
                  password: {
                    type: "string",
                    format: "password",
                    minLength: 8,
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Conta criada" },
          400: { description: "Dados inválidos" },
          409: { description: "E-mail já cadastrado" },
        },
      },
    },
    "/api/users/me": {
      get: {
        tags: ["Users"],
        summary: "Retorna o usuário autenticado",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Usuário encontrado" },
          401: { description: "Token ausente ou inválido" },
        },
      },
    },
  },
};
