import {
  marketplacePaths,
  marketplaceSchemas,
  marketplaceTags,
} from "./openapiMarketplace";

export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "FABRIX API",
    version: "1.0.0",
    description:
      "API da plataforma FABRIX: marketplace de modelos 3D, impressão sob demanda, pagamentos via Stripe Checkout e área do vendedor. Rotas protegidas usam Bearer JWT; as de /api/admin exigem usuário administrador.",
  },
  servers: [{ url: "/" }],
  tags: [
    { name: "Health", description: "Disponibilidade da API" },
    { name: "Auth", description: "Autenticação" },
    { name: "Users", description: "Usuários" },
    {
      name: "Newsletter",
      description: "Inscrição por e-mail (com confirmação) e cancelamento",
    },
    { name: "Support", description: "Contato com a equipe (Ajuda e contato)" },
    {
      name: "Conversations",
      description: "Chat direto entre usuário e criador",
    },
    { name: "Notifications", description: "Notificações internas do usuário" },
    {
      name: "Creators",
      description: "Perfis públicos e seguidores de criadores",
    },
    {
      name: "Interactions",
      description: "Curtidas e favoritos de modelos digitais",
    },
    { name: "Comments", description: "Comentários e moderação de modelos" },
    { name: "Safety", description: "Bloqueios e denúncias de conteúdo" },
    ...marketplaceTags,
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
      AuthTokens: {
        type: "object",
        required: ["accessToken", "accessTokenExpiresAt", "refreshToken"],
        properties: {
          accessToken: {
            type: "string",
            description: "JWT de curta duração (15 minutos por padrão).",
          },
          accessTokenExpiresAt: { type: "string", format: "date-time" },
          refreshToken: {
            type: "string",
            description:
              "Token opaco de uso único. Cada renovação devolve um novo e invalida o anterior.",
          },
        },
      },
      User: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string", example: "Ana Silva" },
          email: { type: "string", format: "email" },
          phone: {
            type: "string",
            nullable: true,
            example: "11999991234",
            description:
              "Só dígitos (DDD + número). Nulo em contas criadas antes do campo existir.",
          },
          cpf: {
            type: "string",
            nullable: true,
            example: "12345678909",
            description:
              "Só dígitos. Aparece apenas para o próprio usuário (login, GET/PATCH /users/me); nunca em /users/all.",
          },
          newsletter: {
            type: "boolean",
            description: "Aceitou receber novidades por e-mail.",
          },
          sellerAuthorized: { type: "boolean" },
          isAdmin: { type: "boolean" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      ...marketplaceSchemas,
    },
  },
  paths: {
    ...marketplacePaths,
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
                  remember: {
                    type: "boolean",
                    default: true,
                    description:
                      '"Manter conectado". true: sessão de JWT_REFRESH_TOKEN_TTL_DAYS dias (padrão 30). false: sessão curta de JWT_REFRESH_TOKEN_SHORT_TTL_HOURS horas (padrão 24). A renovação mantém a duração escolhida.',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Autenticação realizada",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      allOf: [
                        { $ref: "#/components/schemas/AuthTokens" },
                        {
                          type: "object",
                          properties: {
                            user: { $ref: "#/components/schemas/User" },
                          },
                        },
                      ],
                    },
                  },
                },
              },
            },
          },
          400: {
            description: "Dados inválidos",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          401: { description: "Credenciais inválidas" },
          403: {
            description:
              "Conta bloqueada pela administração (só depois de a senha conferir). A mensagem traz o motivo. Em rotas autenticadas e no refresh, uma conta bloqueada recebe 401 e a sessão é encerrada.",
          },
          429: {
            description:
              "Muitas tentativas de login falhas (10 a cada 15 minutos por IP)",
          },
        },
      },
    },
    "/api/auth/forgot-password": {
      post: {
        tags: ["Auth"],
        summary: "Pede o link de redefinição de senha por e-mail",
        description:
          "Responde 202 sempre que o e-mail for válido, exista conta ou não, para não revelar quais e-mails estão cadastrados. " +
          "O link enviado vale PASSWORD_RESET_TTL_MINUTES minutos (padrão 30) e só o mais recente é válido.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email"],
                properties: { email: { type: "string", format: "email" } },
              },
            },
          },
        },
        responses: {
          202: { description: "Pedido aceito" },
          400: {
            description: "E-mail inválido",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          429: {
            description:
              "Muitos pedidos por IP (PASSWORD_FORGOT_RATE_LIMIT por PASSWORD_FORGOT_RATE_WINDOW_MINUTES; padrão 5 por hora)",
          },
        },
      },
    },
    "/api/auth/reset-password": {
      post: {
        tags: ["Auth"],
        summary: "Redefine a senha com o token recebido por e-mail",
        description:
          "O token é de uso único. Ao concluir, todas as sessões (refresh tokens) do usuário são encerradas.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["token", "password"],
                properties: {
                  token: { type: "string" },
                  password: {
                    type: "string",
                    format: "password",
                    minLength: 8,
                    maxLength: 72,
                  },
                },
              },
            },
          },
        },
        responses: {
          204: { description: "Senha redefinida" },
          400: {
            description: "Senha inválida ou link inválido/expirado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          429: {
            description:
              "Muitas tentativas por IP (PASSWORD_RESET_RATE_LIMIT por PASSWORD_RESET_RATE_WINDOW_MINUTES; padrão 10 a cada 15 minutos)",
          },
        },
      },
    },
    "/api/newsletter/subscribe": {
      post: {
        tags: ["Newsletter"],
        summary: "Pede a inscrição na newsletter (double opt-in)",
        description:
          "Responde 202 para qualquer e-mail válido, esteja ele inscrito ou não, para não revelar quem já está na lista. " +
          "Um e-mail novo (ou que tenha cancelado) recebe um link de confirmação válido por 48 horas; só o mais recente vale. " +
          "A inscrição só fica ativa depois do clique no link.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email"],
                properties: { email: { type: "string", format: "email" } },
              },
            },
          },
        },
        responses: {
          202: { description: "Pedido aceito" },
          400: {
            description: "E-mail inválido",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          429: {
            description:
              "Muitas inscrições por IP (NEWSLETTER_SUBSCRIBE_RATE_LIMIT por NEWSLETTER_SUBSCRIBE_RATE_WINDOW_MINUTES; padrão 5 por hora)",
          },
        },
      },
    },
    "/api/newsletter/confirm": {
      post: {
        tags: ["Newsletter"],
        summary: "Confirma a inscrição com o token recebido por e-mail",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["token"],
                properties: { token: { type: "string" } },
              },
            },
          },
        },
        responses: {
          204: { description: "Inscrição ativa" },
          400: {
            description: "Link inválido, já usado ou expirado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          429: { description: "Muitas tentativas por IP" },
        },
      },
    },
    "/api/newsletter/unsubscribe": {
      post: {
        tags: ["Newsletter"],
        summary: "Cancela a inscrição com o token de cancelamento",
        description:
          "Idempotente: cancelar uma inscrição já cancelada também responde 204.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["token"],
                properties: { token: { type: "string" } },
              },
            },
          },
        },
        responses: {
          204: { description: "Inscrição cancelada" },
          400: {
            description: "Token inválido",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          429: { description: "Muitas tentativas por IP" },
        },
      },
    },
    "/api/support-requests": {
      post: {
        tags: ["Support"],
        summary: "Envia uma mensagem para a equipe (Fale com a Fabrix)",
        description:
          "Pública; com token, o chamado fica ligado à conta. Salva o chamado e envia dois e-mails: um para SUPPORT_EMAIL (com Reply-To de quem escreveu) " +
          "e uma confirmação com o protocolo, sem repetir a mensagem. Falha no envio de e-mail não desfaz o chamado.",
        security: [{}, { bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "subject", "message", "consent"],
                properties: {
                  name: { type: "string", maxLength: 120 },
                  email: { type: "string", format: "email" },
                  subject: {
                    type: "string",
                    enum: ["compras", "impressao", "conta", "vender", "outro"],
                  },
                  orderReference: {
                    type: "string",
                    nullable: true,
                    maxLength: 40,
                    example: "FBX-1A2B3C4D",
                  },
                  message: { type: "string", minLength: 20, maxLength: 4000 },
                  consent: {
                    type: "boolean",
                    enum: [true],
                    description: "Precisa ser true.",
                  },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: "Chamado registrado",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "object",
                      properties: {
                        id: { type: "string", format: "uuid" },
                        protocol: { type: "string", example: "AJD-1A2B3C4D" },
                        createdAt: { type: "string", format: "date-time" },
                      },
                    },
                  },
                },
              },
            },
          },
          400: {
            description: "Campo inválido ou consentimento ausente",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          401: { description: "Token enviado, mas inválido ou expirado" },
          429: {
            description:
              "Muitas mensagens (5 por hora por conta ou IP em produção; 10x fora dela)",
          },
        },
      },
    },
    "/api/auth/refresh": {
      post: {
        tags: ["Auth"],
        summary: "Renova a sessão (rotação do refresh token)",
        description:
          "Troca um refresh token válido por um novo par de tokens. O token enviado é invalidado. " +
          "Se um token já usado for apresentado de novo, toda a sessão é revogada (detecção de reutilização).",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["refreshToken"],
                properties: { refreshToken: { type: "string" } },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Sessão renovada",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: { $ref: "#/components/schemas/AuthTokens" },
                  },
                },
              },
            },
          },
          400: {
            description: "Refresh token não informado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          401: {
            description:
              "Token inexistente, expirado ou já utilizado (a sessão é revogada neste último caso)",
          },
          429: {
            description: "Muitas renovações (60 a cada 15 minutos por IP)",
          },
        },
      },
    },
    "/api/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Encerra a sessão do refresh token informado",
        description:
          "Idempotente: responde 204 mesmo que o token seja desconhecido ou já esteja revogado. " +
          "O access token já emitido continua válido até expirar.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["refreshToken"],
                properties: { refreshToken: { type: "string" } },
              },
            },
          },
        },
        responses: {
          204: { description: "Sessão encerrada" },
          400: {
            description: "Refresh token não informado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/api/auth/logout-all": {
      post: {
        tags: ["Auth"],
        summary: "Encerra todas as sessões do usuário autenticado",
        security: [{ bearerAuth: [] }],
        responses: {
          204: { description: "Todas as sessões encerradas" },
          401: { description: "Não autenticado" },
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
                required: ["name", "email", "phone", "password"],
                properties: {
                  name: { type: "string" },
                  email: { type: "string", format: "email" },
                  phone: {
                    type: "string",
                    example: "(11) 99999-1234",
                    description:
                      "Telefone brasileiro com DDD (10 ou 11 dígitos). Aceita máscara e +55; é guardado só com dígitos.",
                  },
                  newsletter: {
                    type: "boolean",
                    default: false,
                    description:
                      "Aceita receber novidades por e-mail. A data do consentimento é registrada.",
                  },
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
      patch: {
        tags: ["Users"],
        summary: "Altera os dados do usuário autenticado",
        description:
          "Atualização parcial: envie só o que mudou. E-mail e senha não são alterados aqui. " +
          "O CPF é opcional (null remove) e único. Mudar newsletter para true registra a data do consentimento.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                minProperties: 1,
                properties: {
                  name: { type: "string", maxLength: 100 },
                  phone: {
                    type: "string",
                    example: "(11) 99999-1234",
                    description:
                      "Telefone brasileiro com DDD. Não pode ser removido.",
                  },
                  cpf: {
                    type: "string",
                    nullable: true,
                    example: "123.456.789-09",
                    description:
                      "CPF válido (aceita máscara; guardado só com dígitos). null remove.",
                  },
                  newsletter: { type: "boolean" },
                  avatarKey: {
                    type: "string",
                    nullable: true,
                    description:
                      "fileKey devolvida por POST /api/uploads/avatar (foto de perfil, a mesma da vitrine do vendedor). null remove a foto e apaga o arquivo antigo. O usuário passa a ter avatarUrl (null sem foto).",
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Usuário atualizado (inclui o CPF)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: { $ref: "#/components/schemas/User" },
                  },
                },
              },
            },
          },
          400: {
            description: "Campo inválido, não permitido ou body vazio",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          401: { description: "Token ausente ou inválido" },
          409: { description: "CPF já está em uso" },
          429: { description: "Muitas alterações (20 por hora)" },
        },
      },
    },
    "/api/conversations": {
      get: {
        tags: ["Conversations"],
        summary: "Lista as conversas do usuário autenticado",
        description:
          "Cada conversa traz unreadCount, isBlocked, otherParticipant (com isCreator e storeName), digitalModel (modelo de origem, pode ser null) e lastMessage (prévia de até 140 caracteres e sentByMe). Com isBlocked = true o histórico continua legível, mas nenhum dos dois consegue enviar mensagens. Conversas sem mensagem aparecem por último.",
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
        description:
          "A conversa é única por comprador e criador. digitalModelId (opcional) guarda o modelo de onde a conversa foi aberta; abrir de novo por outro modelo troca o contexto. A resposta tem o mesmo formato de GET /api/conversations/{id}.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "creatorId",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  digitalModelId: {
                    type: "string",
                    format: "uuid",
                    nullable: true,
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Conversa existente retornada" },
          201: { description: "Conversa criada" },
          400: {
            description:
              "Conversa consigo mesmo ou modelo que não é deste criador",
          },
          403: { description: "Usuários bloqueados" },
          404: { description: "Criador não encontrado" },
        },
      },
    },

    "/api/conversations/{id}": {
      get: {
        tags: ["Conversations"],
        summary: 'Detalhe de uma conversa (painel "Sobre a conversa")',
        description:
          "Mesmo formato da listagem, mais messagesCount, blockedByMe (só quem bloqueou desbloqueia) e purchased (o comprador já pagou pelo modelo de origem).",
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
          200: { description: "Conversa encontrada" },
          404: { description: "Conversa não encontrada ou de outra pessoa" },
        },
      },
    },

    "/api/conversations/{id}/messages": {
      get: {
        tags: ["Conversations"],
        summary: "Lista mensagens de uma conversa",
        description:
          "page = 1 traz as mensagens mais recentes; páginas seguintes vão para o passado. Dentro de cada página a ordem é cronológica. Tempo real (Socket.IO, autenticado com o access token): conversation:message-created, conversation:message-deleted, conversation:messages-read e conversation:typing. O cliente envia conversation:watch (com ack { online }), conversation:unwatch e conversation:typing { conversationId, typing }, e recebe presence:changed { userId, online } de quem acompanha.",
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
          {
            name: "category",
            in: "query",
            schema: {
              type: "string",
              enum: ["social", "prints", "reports", "store"],
            },
            description:
              "social: seguidores, comentários, mensagens e comentário ocultado. prints: impressões. reports: resultado de denúncias. store: modelos, vendedor, repasses e solicitação.",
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
    "/api/creators/{id}": {
      get: {
        tags: ["Creators"],
        summary: "Retorna o perfil público de um criador",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          200: {
            description:
              "Criador encontrado. Inclui city, materials, capacity, avatarUrl, coverUrl, followersCount, followingCount e modelsCount. bio, city e materials vêm da vitrine editada pelo vendedor (PUT /api/seller/storefront) ou, enquanto ele não editou, da solicitação aprovada. Nunca expõe o documento da solicitação.",
          },
          404: { description: "Criador não encontrado" },
        },
      },
    },

    "/api/creators/{id}/models": {
      get: {
        tags: ["Creators"],
        summary: "Lista modelos publicados por um criador",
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
            schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
          },
        ],
        responses: {
          200: { description: "Modelos encontrados" },
          404: { description: "Criador não encontrado" },
        },
      },
    },

    "/api/creators/{id}/follow-state": {
      get: {
        tags: ["Creators"],
        summary: "Consulta o estado de follow do usuário autenticado",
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
          200: { description: "Estado retornado" },
          401: { description: "Token ausente ou inválido" },
          404: { description: "Criador não encontrado" },
        },
      },
    },

    "/api/creators/{id}/follow": {
      put: {
        tags: ["Creators"],
        summary: "Segue um criador",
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
          200: { description: "Criador seguido" },
          400: { description: "Tentativa de seguir a si mesmo" },
          403: { description: "Usuários bloqueados" },
          404: { description: "Criador não encontrado" },
        },
      },
      delete: {
        tags: ["Creators"],
        summary: "Deixa de seguir um criador",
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
          200: { description: "Follow removido" },
          404: { description: "Criador não encontrado" },
        },
      },
    },

    "/api/creators/{id}/followers": {
      get: {
        tags: ["Social"],
        summary: "Seguidores de um criador",
        description:
          "Público (login opcional). Cada pessoa traz id, name, storeName, isCreator, followersCount, followedByMe (de quem está logado) e followedAt. Nunca expõe e-mail.",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
          {
            name: "search",
            in: "query",
            schema: { type: "string", maxLength: 100 },
          },
          {
            name: "page",
            in: "query",
            schema: { type: "integer", minimum: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 50 },
          },
        ],
        responses: {
          200: { description: "Lista paginada" },
          404: { description: "Criador não encontrado" },
        },
      },
    },
    "/api/creators/{id}/following": {
      get: {
        tags: ["Social"],
        summary: "Criadores que um criador segue",
        description: "Mesmo formato de /followers.",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
          {
            name: "search",
            in: "query",
            schema: { type: "string", maxLength: 100 },
          },
          {
            name: "page",
            in: "query",
            schema: { type: "integer", minimum: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 50 },
          },
        ],
        responses: {
          200: { description: "Lista paginada" },
          404: { description: "Criador não encontrado" },
        },
      },
    },

    "/api/me/following": {
      get: {
        tags: ["Creators"],
        summary: "Lista os criadores seguidos pelo usuário autenticado",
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
          200: { description: "Criadores seguidos encontrados" },
          401: { description: "Token ausente ou inválido" },
        },
      },
    },

    "/api/digital-models/{id}/interactions": {
      get: {
        tags: ["Interactions"],
        summary: "Retorna a quantidade pública de curtidas de um modelo",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          200: { description: "Interações retornadas" },
          404: { description: "Modelo não encontrado" },
        },
      },
    },

    "/api/digital-models/{id}/interactions/me": {
      get: {
        tags: ["Interactions"],
        summary:
          "Retorna o estado de curtida e favorito do usuário autenticado",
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
          200: { description: "Estado das interações retornado" },
          401: { description: "Token ausente ou inválido" },
          404: { description: "Modelo não encontrado" },
        },
      },
    },

    "/api/digital-models/{id}/like": {
      put: {
        tags: ["Interactions"],
        summary: "Curte um modelo publicado",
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
          200: { description: "Modelo curtido" },
          404: { description: "Modelo não encontrado" },
        },
      },
      delete: {
        tags: ["Interactions"],
        summary: "Remove a curtida de um modelo",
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
          200: { description: "Curtida removida" },
          404: { description: "Modelo não encontrado" },
        },
      },
    },

    "/api/digital-models/{id}/favorite": {
      put: {
        tags: ["Interactions"],
        summary: "Adiciona um modelo aos favoritos do usuário",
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
          200: { description: "Modelo favoritado" },
          404: { description: "Modelo não encontrado" },
        },
      },
      delete: {
        tags: ["Interactions"],
        summary: "Remove um modelo dos favoritos do usuário",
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
          200: { description: "Favorito removido" },
          404: { description: "Modelo não encontrado" },
        },
      },
    },

    "/api/me/favorites": {
      get: {
        tags: ["Interactions"],
        summary: "Lista os modelos favoritos do usuário autenticado",
        description:
          "Ordenados do favoritado mais recentemente para o mais antigo.",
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
          200: { description: "Favoritos encontrados" },
          401: { description: "Token ausente ou inválido" },
        },
      },
    },
    "/api/digital-models/{id}/comments": {
      get: {
        tags: ["Comments"],
        summary: "Lista comentários públicos ativos de um modelo",
        description:
          "Rota pública. Se for enviado um token, comentários de usuários com quem existe bloqueio (em qualquer direção) ficam ocultos. Token inválido responde 401.",
        security: [{}, { bearerAuth: [] }],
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
            schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
          },
        ],
        responses: {
          200: { description: "Comentários encontrados" },
          401: { description: "Token enviado, mas inválido" },
          404: { description: "Modelo não encontrado" },
        },
      },
      post: {
        tags: ["Comments"],
        summary: "Cria um comentário em um modelo publicado",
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
          201: { description: "Comentário criado" },
          400: { description: "Comentário inválido" },
          401: { description: "Token ausente ou inválido" },
          403: {
            description: "Existe bloqueio entre o autor e o criador do modelo",
          },
          404: { description: "Modelo não encontrado" },
        },
      },
    },

    "/api/comments/{id}": {
      get: {
        tags: ["Comments"],
        summary: "Comentário visível com autor e modelo (contexto da denúncia)",
        description:
          "Só comentários ativos. Traz o autor (id e nome) e o modelo (id, título, thumbnail, preço e vendedor).",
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
          200: { description: "Comentário encontrado" },
          401: { description: "Token ausente ou inválido" },
          404: { description: "Comentário não encontrado ou já ocultado" },
        },
      },
      delete: {
        tags: ["Comments"],
        summary: "Exclui logicamente o próprio comentário",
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
          200: { description: "Comentário excluído" },
          403: { description: "Comentário pertence a outro usuário" },
          404: { description: "Comentário não encontrado" },
        },
      },
    },

    "/api/comments/{id}/hide": {
      patch: {
        tags: ["Comments"],
        summary: "Oculta um comentário como criador do modelo ou administrador",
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
          required: false,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  reason: {
                    type: "string",
                    maxLength: 500,
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Comentário ocultado" },
          403: { description: "Sem permissão para moderar" },
          404: { description: "Comentário não encontrado" },
        },
      },
    },

    "/api/comments/{id}/restore": {
      patch: {
        tags: ["Comments"],
        summary: "Restaura um comentário ocultado",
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
          200: { description: "Comentário restaurado" },
          400: { description: "Comentário não está ocultado" },
          403: { description: "Sem permissão para moderar" },
          404: { description: "Comentário não encontrado" },
        },
      },
    },

    "/api/users/{id}/block": {
      put: {
        tags: ["Safety"],
        summary: "Bloqueia um usuário e remove follows existentes",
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
          200: { description: "Usuário bloqueado" },
          400: { description: "Tentativa de bloquear a si mesmo" },
          404: { description: "Usuário não encontrado" },
        },
      },
      delete: {
        tags: ["Safety"],
        summary: "Desbloqueia um usuário",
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
          200: { description: "Usuário desbloqueado" },
          401: { description: "Token ausente ou inválido" },
        },
      },
    },

    "/api/me/blocks": {
      get: {
        tags: ["Safety"],
        summary: "Lista usuários bloqueados pelo usuário autenticado",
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
          200: { description: "Usuários bloqueados encontrados" },
          401: { description: "Token ausente ou inválido" },
        },
      },
    },

    "/api/reports/comments/{id}": {
      post: {
        tags: ["Safety"],
        summary: "Denuncia um comentário",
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
                required: ["reason"],
                properties: {
                  reason: {
                    type: "string",
                    enum: [
                      "spam",
                      "abusive",
                      "hate",
                      "sexual",
                      "intellectual_property",
                      "other",
                    ],
                  },
                  details: {
                    type: "string",
                    maxLength: 2000,
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Denúncia criada" },
          400: {
            description:
              "Denúncia do próprio comentário ou comentário já oculto",
          },
          401: { description: "Token ausente ou inválido" },
          409: { description: "Comentário já denunciado pelo usuário" },
          404: { description: "Comentário não encontrado" },
        },
      },
    },

    "/api/reports/models/{id}": {
      post: {
        tags: ["Safety"],
        summary: "Denuncia um modelo digital publicado",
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
                required: ["reason"],
                properties: {
                  reason: {
                    type: "string",
                    enum: [
                      "spam",
                      "abusive",
                      "hate",
                      "sexual",
                      "intellectual_property",
                      "other",
                    ],
                  },
                  details: {
                    type: "string",
                    maxLength: 2000,
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Denúncia criada" },
          400: {
            description: "Denúncia do próprio modelo",
          },
          401: { description: "Token ausente ou inválido" },
          409: { description: "Modelo já denunciado pelo usuário" },
          404: { description: "Modelo não encontrado ou não publicado" },
        },
      },
    },

    "/api/reports/conversations/{id}": {
      post: {
        tags: ["Safety"],
        summary: "Denuncia uma conversa (a última mensagem da outra pessoa)",
        description:
          "Só participantes. A denúncia aponta para a mensagem mais recente da outra pessoa (target_type message): o admin vê essa mensagem e as anteriores da conversa. Uma denúncia por mensagem; com mensagens novas dá para denunciar de novo. Procedente com hideContent remove a mensagem da conversa para os dois.",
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
                required: ["reason"],
                properties: {
                  reason: {
                    type: "string",
                    enum: [
                      "spam",
                      "abusive",
                      "hate",
                      "sexual",
                      "intellectual_property",
                      "other",
                    ],
                  },
                  details: {
                    type: "string",
                    maxLength: 2000,
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Denúncia criada" },
          400: { description: "A outra pessoa ainda não enviou mensagens" },
          401: { description: "Token ausente ou inválido" },
          404: { description: "Conversa não encontrada ou de outra pessoa" },
          409: { description: "Esta mensagem já foi denunciada pelo usuário" },
        },
      },
    },

    "/api/reports/mine": {
      get: {
        tags: ["Safety"],
        summary: "Denúncias feitas pelo próprio usuário",
        description:
          "Mais recentes primeiro. Cada denúncia traz um resumo do alvo (trecho do comentário, modelo e se o conteúdo saiu do ar). Não inclui a nota interna da moderação nem quem analisou.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "status",
            in: "query",
            schema: {
              type: "string",
              enum: ["pending", "reviewed", "dismissed"],
            },
          },
          {
            name: "page",
            in: "query",
            schema: { type: "integer", minimum: 1, default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 50, default: 10 },
          },
        ],
        responses: {
          200: { description: "Denúncias do usuário (paginado)" },
          400: { description: "Status inválido" },
          401: { description: "Token ausente ou inválido" },
        },
      },
    },

    "/api/reports/mine/{id}": {
      get: {
        tags: ["Safety"],
        summary: "Detalhe de uma denúncia do próprio usuário",
        description:
          "Mesmo formato de /api/reports/mine. Denúncia de outra pessoa responde 404.",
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
          200: { description: "Denúncia encontrada" },
          401: { description: "Token ausente ou inválido" },
          404: { description: "Denúncia não encontrada" },
        },
      },
    },

    "/api/reports": {
      get: {
        tags: ["Safety"],
        summary: "Lista denúncias para análise administrativa",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "status",
            in: "query",
            schema: {
              type: "string",
              enum: ["pending", "reviewed", "dismissed"],
            },
          },
          {
            name: "targetType",
            in: "query",
            description: "Filtra pelo tipo de conteúdo denunciado.",
            schema: { type: "string", enum: ["comment", "model", "message"] },
          },
          {
            name: "q",
            in: "query",
            description:
              "Busca pelo protocolo (ex.: DEN-2026-AB12), só pelo início do identificador (AB12) ou pelo id completo. Valor fora desse formato devolve 400.",
            schema: { type: "string", maxLength: 40 },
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
          200: {
            description:
              "Denúncias encontradas (a resposta traz também `counts` por situação, que respeita `q` e `targetType`, mas não `status`), cada uma com `target`: resumo do conteúdo denunciado (comentário com texto completo e status, ou modelo). `null` quando o alvo não existe mais ou é uma mensagem de chat (privada).",
          },
          403: { description: "Apenas administradores" },
        },
      },
    },

    "/api/reports/{id}": {
      get: {
        tags: ["Safety"],
        summary: "Detalha uma denúncia com o resumo do conteúdo denunciado",
        description:
          "target traz o comentário (texto, autor, modelo) ou o modelo (título, status, vendedor). É null quando o conteúdo não existe mais.",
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
          200: { description: "Denúncia encontrada" },
          403: { description: "Apenas administradores" },
          404: { description: "Denúncia não encontrada" },
        },
      },
    },

    "/api/reports/{id}/review": {
      patch: {
        tags: ["Safety"],
        summary: "Analisa uma denúncia como administrador",
        description:
          "Status reviewed significa denúncia procedente: por padrão o comentário é ocultado na mesma operação, as outras denúncias pendentes do mesmo comentário são resolvidas junto, e o autor recebe a notificação comment_hidden. Os denunciantes (inclusive os das denúncias resolvidas junto) recebem a notificação report_reviewed, cujo data traz status e, quando informada, a justificativa em resolutionNote. Em denúncia de mensagem (conversa), a mensagem é removida da conversa para os dois participantes. Use hideContent = false para só registrar a análise.",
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
                required: ["status"],
                properties: {
                  status: {
                    type: "string",
                    enum: ["reviewed", "dismissed"],
                  },
                  resolutionNote: {
                    type: "string",
                    maxLength: 2000,
                  },
                  hideContent: {
                    type: "boolean",
                    default: true,
                    description:
                      "Só vale com status reviewed. false registra a análise sem ocultar o comentário.",
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description:
              "Denúncia analisada. A resposta inclui contentHidden e relatedReportsResolved.",
          },
          400: { description: "Denúncia já analisada ou status inválido" },
          403: { description: "Apenas administradores" },
          404: { description: "Denúncia não encontrada" },
        },
      },
    },
  },
};
