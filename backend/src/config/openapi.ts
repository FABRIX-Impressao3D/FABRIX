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
    {
      name: "Conversations",
      description: "Chat direto entre usuário e criador",
    },
    { name: "Notifications", description: "Notificações internas do usuário" },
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
    "/api/conversations": {
      get: {
        tags: ["Conversations"],
        summary: "Lista as conversas do usuário autenticado",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", minimum: 1, default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
          },
        ],
        responses: {
          200: { description: "Conversas encontradas" },
          401: { description: "Token ausente ou inválido" },
        },
      },
    },

    "/api/conversations/creators/{creatorId}": {
      post: {
        tags: ["Conversations"],
        summary: "Abre ou reutiliza uma conversa com um criador",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "creatorId",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          200: { description: "Conversa existente retornada" },
          201: { description: "Conversa criada" },
          400: { description: "Tentativa de iniciar conversa consigo mesmo" },
          403: { description: "Usuários bloqueados" },
          404: { description: "Criador não encontrado" },
        },
      },
    },

    "/api/conversations/{id}/messages": {
      get: {
        tags: ["Conversations"],
        summary: "Lista mensagens de uma conversa",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
          {
            name: "page",
            in: "query",
            schema: { type: "integer", minimum: 1, default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 100, default: 50 },
          },
        ],
        responses: {
          200: { description: "Mensagens encontradas" },
          404: { description: "Conversa não encontrada" },
        },
      },
      post: {
        tags: ["Conversations"],
        summary: "Envia uma mensagem",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["body"],
                properties: {
                  body: {
                    type: "string",
                    minLength: 1,
                    maxLength: 2000,
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Mensagem enviada" },
          403: { description: "Usuários bloqueados" },
          404: { description: "Conversa não encontrada" },
          429: { description: "Limite de mensagens excedido" },
        },
      },
    },

    "/api/conversations/{id}/messages/{messageId}": {
      delete: {
        tags: ["Conversations"],
        summary: "Exclui logicamente uma mensagem enviada pelo próprio usuário",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
          {
            name: "messageId",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          200: { description: "Mensagem excluída" },
          403: { description: "Mensagem pertence a outro usuário" },
          404: { description: "Conversa ou mensagem não encontrada" },
        },
      },
    },

    "/api/conversations/{id}/read": {
      patch: {
        tags: ["Conversations"],
        summary: "Marca mensagens recebidas como lidas",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          200: { description: "Mensagens marcadas como lidas" },
          404: { description: "Conversa não encontrada" },
        },
      },
    },

    "/api/notifications": {
      get: {
        tags: ["Notifications"],
        summary: "Lista notificações do usuário autenticado",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "unreadOnly",
            in: "query",
            schema: { type: "boolean", default: false },
          },
          {
            name: "page",
            in: "query",
            schema: { type: "integer", minimum: 1, default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
          },
        ],
        responses: {
          200: { description: "Notificações encontradas" },
          401: { description: "Token ausente ou inválido" },
        },
      },
    },

    "/api/notifications/unread-count": {
      get: {
        tags: ["Notifications"],
        summary: "Retorna a quantidade de notificações não lidas",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Quantidade retornada" },
          401: { description: "Token ausente ou inválido" },
        },
      },
    },

    "/api/notifications/read-all": {
      patch: {
        tags: ["Notifications"],
        summary: "Marca todas as notificações como lidas",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Notificações atualizadas" },
          401: { description: "Token ausente ou inválido" },
        },
      },
    },

    "/api/notifications/{id}/read": {
      patch: {
        tags: ["Notifications"],
        summary: "Marca uma notificação como lida",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          200: { description: "Notificação atualizada" },
          404: { description: "Notificação não encontrada" },
        },
      },
    },
  },
};
