// Documentação OpenAPI das rotas de marketplace, pagamentos, impressão 3D,
// painel do vendedor e administração. Fica separada de openapi.ts só para o
// arquivo principal não ficar gigante; os dois são unidos lá.

// ---------- helpers ----------
const bearer = [{ bearerAuth: [] }];

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

const uuid = { type: "string", format: "uuid" };

const dateTime = { type: "string", format: "date-time" };

const nullable = (schema: Record<string, unknown>) => ({
  ...schema,
  nullable: true,
});

const pathParam = (name: string, description?: string) => ({
  name,
  in: "path",
  required: true,
  ...(description ? { description } : {}),
  schema: uuid,
});

const pageParams = [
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
];

const jsonContent = (schema: Record<string, unknown>) => ({
  "application/json": { schema },
});

const jsonBody = (schema: Record<string, unknown>, required = true) => ({
  required,
  content: jsonContent(schema),
});

const data = (schema: Record<string, unknown>) => ({
  type: "object",
  properties: { data: schema },
});

const dataList = (item: Record<string, unknown>) =>
  data({ type: "array", items: item });

const paginated = (item: Record<string, unknown>) => ({
  type: "object",
  properties: {
    data: { type: "array", items: item },
    pagination: ref("Pagination"),
  },
});

const ok = (description: string, schema?: Record<string, unknown>) => ({
  description,
  ...(schema ? { content: jsonContent(schema) } : {}),
});

const unauthorized = { description: "Token ausente ou inválido" };
const forbiddenAdmin = { description: "Apenas administradores" };
const forbiddenSeller = {
  description: "Usuário sem autorização de vendedor",
};
const notFound = (what: string) => ({
  description: `${what} não encontrado(a)`,
});
const invalid = { description: "Dados inválidos" };
const conflict = (what: string) => ({ description: what });
// Limite por janela (uploadLimiter) ou cota diária por conta.
const uploadLimit = {
  description: "Muitos envios em pouco tempo ou limite diário de envios atingido",
};

const multipartFile = (description: string) => ({
  required: true,
  content: {
    "multipart/form-data": {
      schema: {
        type: "object",
        required: ["file"],
        properties: {
          file: { type: "string", format: "binary", description },
        },
      },
    },
  },
});

// ---------- tags ----------
export const marketplaceTags = [
  { name: "Catalog", description: "Catálogo público e categorias" },
  { name: "Seller", description: "Modelos do vendedor e painel financeiro" },
  { name: "Cart", description: "Carrinho de compras" },
  { name: "Orders", description: "Pedidos de compra" },
  { name: "Payments", description: "Pagamento via Stripe Checkout" },
  {
    name: "Library",
    description: "Biblioteca e download de modelos comprados",
  },
  { name: "Print", description: "Serviço de impressão 3D" },
  { name: "Addresses", description: "Livro de endereços e consulta de CEP" },
  { name: "Shipping", description: "Frete por região" },
  { name: "Uploads", description: "Envio de arquivos" },
  {
    name: "SellerApplications",
    description: "Solicitações para virar vendedor",
  },
  {
    name: "Admin",
    description: "Moderação, repasses e operação (administradores)",
  },
  { name: "Webhooks", description: "Retornos de serviços externos" },
];

// ---------- schemas ----------
export const marketplaceSchemas = {
  Pagination: {
    type: "object",
    properties: {
      page: { type: "integer" },
      limit: { type: "integer" },
      totalItems: { type: "integer" },
      totalPages: { type: "integer" },
    },
  },
  Category: {
    type: "object",
    properties: {
      id: uuid,
      name: { type: "string", example: "Miniaturas" },
      slug: { type: "string", example: "miniaturas" },
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  CategorySummary: {
    type: "object",
    properties: {
      id: uuid,
      name: { type: "string" },
      slug: { type: "string" },
    },
  },
  DigitalModelStatus: {
    type: "string",
    enum: [
      "draft",
      "pending_review",
      "published",
      "rejected",
      "suspended",
      "archived",
    ],
    description:
      "draft: em edição. pending_review: aguardando moderação. published: à venda. rejected: reprovado (veja reviewNote). suspended: removido da venda pela moderação. archived: retirado pelo vendedor.",
  },
  DigitalModel: {
    type: "object",
    description: "Visão pública de um modelo digital (sem o arquivo).",
    properties: {
      id: uuid,
      sellerId: uuid,
      seller: nullable({
        type: "object",
        properties: { id: uuid, name: { type: "string" } },
      }),
      title: { type: "string", maxLength: 150 },
      description: { type: "string" },
      priceCents: { type: "integer", minimum: 0, example: 1500 },
      thumbnailUrl: nullable({ type: "string", format: "uri" }),
      status: ref("DigitalModelStatus"),
      categories: { type: "array", items: ref("CategorySummary") },
      fileFormat: nullable({ type: "string", example: "STL" }),
      previewAvailable: {
        type: "boolean",
        description: "O arquivo abre no visualizador 3D (STL, OBJ ou 3MF).",
      },
      createdAt: dateTime,
      updatedAt: dateTime,
      likesCount: {
        type: "integer",
        description: "Presente apenas em GET /api/digital-models e /{id}.",
      },
      favoritesCount: { type: "integer" },
      commentsCount: {
        type: "integer",
        description: "Só comentários ativos (não ocultos nem apagados).",
      },
      likedByMe: {
        type: "boolean",
        description: "Só vem quando a requisição tem token válido.",
      },
      favoritedByMe: {
        type: "boolean",
        description: "Só vem quando a requisição tem token válido.",
      },
    },
  },
  SellerDigitalModel: {
    allOf: [
      ref("DigitalModel"),
      {
        type: "object",
        properties: {
          fileKey: {
            type: "string",
            example: "models/3f1c...-.stl",
            description:
              "Chave do arquivo no armazenamento (visível só ao dono).",
          },
          reviewNote: nullable({
            type: "string",
            description:
              "Motivo da última decisão da moderação (reprovação ou suspensão).",
          }),
          reviewedAt: nullable(dateTime),
        },
      },
    ],
  },
  Cart: {
    type: "object",
    properties: {
      id: uuid,
      userId: uuid,
      itemCount: { type: "integer" },
      totalPriceCents: { type: "integer" },
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { ...uuid, description: "Id do item do carrinho." },
            digitalModel: {
              type: "object",
              properties: {
                id: uuid,
                title: { type: "string" },
                priceCents: { type: "integer" },
                thumbnailUrl: nullable({ type: "string" }),
                seller: {
                  type: "object",
                  properties: { id: uuid, name: { type: "string" } },
                },
                categories: { type: "array", items: ref("CategorySummary") },
              },
            },
            createdAt: dateTime,
          },
        },
      },
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  OrderStatus: {
    type: "string",
    enum: ["pending_payment", "paid", "canceled"],
  },
  Coupon: {
    type: "object",
    properties: {
      id: uuid,
      code: { type: "string" },
      type: { type: "string", enum: ["percent", "fixed"] },
      value: { type: "integer" },
      minOrderCents: { type: "integer" },
      maxRedemptions: { type: "integer", nullable: true },
      maxPerUser: { type: "integer" },
      startsAt: nullable(dateTime),
      expiresAt: nullable(dateTime),
      active: { type: "boolean" },
      used: {
        type: "integer",
        description:
          "Pedidos pendentes ou pagos que usam o cupom (só na listagem).",
      },
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  Order: {
    type: "object",
    properties: {
      id: uuid,
      buyerId: uuid,
      subtotalCents: {
        type: "integer",
        description: "Soma dos itens, antes do cupom.",
      },
      discountCents: { type: "integer", description: "Desconto do cupom." },
      coupon: nullable({
        type: "object",
        properties: { code: { type: "string", example: "BEMVINDO10" } },
      }),
      totalPriceCents: {
        type: "integer",
        description: "Valor cobrado (subtotal - desconto).",
      },
      status: ref("OrderStatus"),
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: uuid,
            digitalModelId: uuid,
            sellerId: uuid,
            priceCents: {
              type: "integer",
              description: "Preço congelado no momento do checkout.",
            },
            digitalModel: {
              type: "object",
              properties: {
                id: uuid,
                title: { type: "string" },
                thumbnailUrl: nullable({ type: "string" }),
              },
            },
            seller: {
              type: "object",
              properties: { id: uuid, name: { type: "string" } },
            },
            createdAt: dateTime,
          },
        },
      },
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  Payment: {
    type: "object",
    properties: {
      id: uuid,
      orderId: uuid,
      amountCents: { type: "integer" },
      method: nullable({
        type: "string",
        enum: ["pix", "credit_card", "boleto"],
        description: "Preenchido depois que o cliente paga.",
      }),
      status: { type: "string", enum: ["pending", "paid", "failed"] },
      transactionId: nullable({
        type: "string",
        description: "Id do PaymentIntent no Stripe.",
      }),
      paidAt: nullable(dateTime),
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  OrderCheckoutSession: {
    type: "object",
    properties: {
      paid: {
        type: "boolean",
        description: "true quando o pedido era gratuito e já foi liberado.",
      },
      url: nullable({
        type: "string",
        format: "uri",
        description:
          "Página de pagamento do Stripe. Redirecione o cliente para ela.",
      }),
      expiresAt: nullable(dateTime),
    },
  },
  PrintCheckoutSession: {
    type: "object",
    properties: {
      url: nullable({ type: "string", format: "uri" }),
      expiresAt: dateTime,
    },
  },
  LibraryItem: {
    type: "object",
    properties: {
      orderId: uuid,
      purchasedAt: dateTime,
      pricePaidCents: { type: "integer" },
      digitalModel: {
        type: "object",
        properties: {
          id: uuid,
          title: { type: "string" },
          thumbnailUrl: nullable({ type: "string" }),
          seller: {
            type: "object",
            properties: { id: uuid, name: { type: "string" } },
          },
          categories: { type: "array", items: ref("CategorySummary") },
        },
      },
    },
  },
  DownloadAuthorization: {
    type: "object",
    properties: {
      digitalModelId: uuid,
      title: { type: "string" },
      authorizedAt: dateTime,
      accessType: { type: "string", enum: ["buyer", "seller"] },
      downloadUrl: {
        type: "string",
        format: "uri",
        description: "URL pré-assinada que expira em 15 minutos.",
      },
    },
  },
  ModelPreview: {
    type: "object",
    properties: {
      format: { type: "string", enum: ["stl", "obj", "3mf"] },
      sizeBytes: { type: "integer" },
      dimensionsMm: {
        type: "object",
        nullable: true,
        description:
          "Caixa envolvente em mm, da análise feita no upload (null se não houve análise).",
        properties: {
          x: { type: "number" },
          y: { type: "number" },
          z: { type: "number" },
        },
      },
      url: {
        type: "string",
        format: "uri",
        description: "URL pré-assinada do arquivo que expira em 5 minutos.",
      },
    },
  },
  PrintMaterial: {
    type: "string",
    enum: ["pla", "abs", "petg", "resin", "tpu"],
  },
  PrintRequestStatus: {
    type: "string",
    enum: [
      "requested",
      "quoted",
      "paid",
      "in_production",
      "shipped",
      "delivered",
      "canceled",
    ],
    description:
      "requested: aguardando cotação. quoted: cotada, aguardando pagamento. paid: paga. in_production: sendo impressa. shipped: enviada (veja trackingCode). delivered: entregue. canceled: cancelada.",
  },
  ShippingQuote: {
    type: "object",
    properties: {
      region: { type: "string", enum: ["N", "NE", "CO", "SE", "S"] },
      priceCents: { type: "integer" },
      deliveryDays: { type: "integer", description: "Dias úteis." },
    },
  },
  ShippingRate: {
    type: "object",
    properties: {
      region: { type: "string", enum: ["N", "NE", "CO", "SE", "S"] },
      priceCents: { type: "integer" },
      deliveryDays: { type: "integer" },
      active: { type: "boolean" },
    },
  },
  Address: {
    type: "object",
    properties: {
      id: uuid,
      label: nullable({ type: "string", maxLength: 30, example: "Casa" }),
      recipient: { type: "string" },
      phone: nullable({
        type: "string",
        description: "Só dígitos (DDD + número).",
      }),
      cep: { type: "string", example: "01310100" },
      street: { type: "string" },
      number: { type: "string" },
      complement: nullable({ type: "string" }),
      district: { type: "string" },
      city: { type: "string" },
      state: { type: "string", example: "SP" },
      isDefault: { type: "boolean" },
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  AddressInput: {
    type: "object",
    required: [
      "recipient",
      "cep",
      "street",
      "number",
      "district",
      "city",
      "state",
    ],
    properties: {
      label: { type: "string", maxLength: 30 },
      recipient: { type: "string", maxLength: 120 },
      phone: { type: "string", example: "(11) 99999-8888" },
      cep: { type: "string", example: "01310-100" },
      street: { type: "string", maxLength: 150 },
      number: { type: "string", maxLength: 20 },
      complement: { type: "string", maxLength: 80 },
      district: { type: "string", maxLength: 80 },
      city: { type: "string", maxLength: 80 },
      state: { type: "string", example: "SP" },
      isDefault: { type: "boolean" },
    },
  },
  MeshAnalysis: {
    type: "object",
    description:
      "Análise da malha feita no servidor no upload. Os formatos não guardam unidade: assume-se milímetro.",
    properties: {
      format: { type: "string", enum: ["stl", "obj", "3mf"] },
      triangleCount: { type: "integer" },
      boundingBoxMm: {
        type: "object",
        properties: {
          x: { type: "number" },
          y: { type: "number" },
          z: { type: "number" },
        },
      },
      volumeCm3: { type: "number" },
      watertight: nullable({
        type: "boolean",
        description:
          "Malha fechada (cada aresta em exatamente 2 faces, orientação consistente). null se a verificação foi ignorada por tamanho.",
      }),
      objectCount: nullable({
        type: "integer",
        description: "Partes separadas no arquivo.",
      }),
      degenerateFaces: { type: "integer" },
      invertedNormals: nullable({ type: "boolean" }),
      warnings: {
        type: "array",
        items: {
          type: "object",
          properties: {
            code: {
              type: "string",
              enum: [
                "not_watertight",
                "inverted_normals",
                "degenerate_faces",
                "multiple_objects",
                "tiny",
                "huge",
                "topology_skipped",
              ],
            },
            message: { type: "string" },
          },
        },
      },
    },
  },
  PrintScale: {
    type: "object",
    properties: {
      scalePercent: { type: "number" },
      finalSizeMm: {
        type: "object",
        properties: {
          x: { type: "number" },
          y: { type: "number" },
          z: { type: "number" },
        },
      },
      volumeCm3: {
        type: "number",
        description: "Volume de uma peça, já com a escala (cresce ao cubo).",
      },
      warnings: { type: "array", items: { type: "object" } },
    },
  },
  PrintEstimate: {
    type: "object",
    properties: {
      estimatedPriceCents: { type: "integer" },
      unitPriceCents: { type: "integer" },
      setupFeeCents: { type: "integer" },
      scale: nullable(ref("PrintScale")),
    },
  },
  PrintRequest: {
    type: "object",
    properties: {
      id: uuid,
      userId: uuid,
      digitalModelId: nullable(uuid),
      customFileKey: nullable({
        type: "string",
        example: "print-files/9a0b....stl",
      }),
      material: ref("PrintMaterial"),
      color: { type: "string" },
      infillPercentage: { type: "integer", minimum: 10, maximum: 100 },
      layerHeightMm: { type: "number", minimum: 0.05, maximum: 0.4 },
      quantity: { type: "integer", minimum: 1, maximum: 100 },
      notes: nullable({ type: "string" }),
      shippingAddress: { type: "string" },
      shippingTo: nullable(ref("AddressInput")),
      addressId: nullable(uuid),
      shippingCents: {
        type: "integer",
        description:
          "Frete da região do destino, congelado ao criar o pedido. Pedidos antigos têm 0 (a cotação já incluía o frete).",
      },
      shippingDays: nullable({ type: "integer" }),
      shippingRegion: nullable({ type: "string" }),
      totalCents: nullable({
        type: "integer",
        description: "Cotação da impressão + frete (valor cobrado).",
      }),
      analysis: nullable(ref("MeshAnalysis")),
      scalePercent: { type: "number", default: 100 },
      finalSizeMm: nullable({
        type: "object",
        properties: {
          x: { type: "number" },
          y: { type: "number" },
          z: { type: "number" },
        },
      }),
      volumeCm3: nullable({ type: "number" }),
      trackingCode: nullable({ type: "string" }),
      estimatedPriceCents: { type: "integer" },
      quotedPriceCents: nullable({
        type: "integer",
        description:
          "Preço da impressão definido pela operação, sem o frete (somado na cobrança).",
      }),
      operatorNote: nullable({ type: "string" }),
      paidAt: nullable(dateTime),
      refundedAt: nullable(dateTime),
      status: ref("PrintRequestStatus"),
      digitalModel: nullable({
        type: "object",
        properties: {
          id: uuid,
          title: { type: "string" },
          thumbnailUrl: nullable({ type: "string" }),
        },
      }),
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  AdminPrintRequest: {
    type: "object",
    properties: {
      id: uuid,
      status: ref("PrintRequestStatus"),
      user: {
        type: "object",
        properties: {
          id: uuid,
          name: { type: "string" },
          email: { type: "string", format: "email" },
        },
      },
      digitalModel: nullable({
        type: "object",
        properties: {
          id: uuid,
          title: { type: "string" },
          thumbnailUrl: nullable({ type: "string" }),
        },
      }),
      hasCustomFile: { type: "boolean" },
      material: ref("PrintMaterial"),
      color: { type: "string" },
      infillPercentage: { type: "integer" },
      layerHeightMm: { type: "number" },
      quantity: { type: "integer" },
      notes: nullable({ type: "string" }),
      shippingAddress: { type: "string" },
      trackingCode: nullable({ type: "string" }),
      estimatedPriceCents: { type: "integer" },
      quotedPriceCents: nullable({ type: "integer" }),
      operatorNote: nullable({ type: "string" }),
      paidAt: nullable(dateTime),
      refundedAt: nullable(dateTime),
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  SellerApplicationInput: {
    type: "object",
    description:
      "Todos os campos são opcionais no rascunho; null limpa o campo. Ao enviar são obrigatórios: storeName, bio, document e city.",
    properties: {
      storeName: { type: "string", maxLength: 100 },
      bio: { type: "string", maxLength: 2000 },
      portfolioUrl: { type: "string", format: "uri" },
      document: {
        type: "string",
        example: "529.982.247-25",
        description:
          "CPF ou CNPJ válidos (aceita máscara; guardado só com dígitos).",
      },
      city: { type: "string", maxLength: 100 },
      experience: { type: "string", maxLength: 2000 },
      materials: {
        type: "array",
        maxItems: 10,
        items: { type: "string", maxLength: 40 },
      },
      capacity: { type: "string", maxLength: 200 },
      portfolioFileKeys: {
        type: "array",
        maxItems: 5,
        items: { type: "string" },
        description:
          "Chaves devolvidas por POST /api/uploads/portfolio (arquivos do próprio usuário).",
      },
    },
  },
  SellerApplicationEvent: {
    type: "object",
    properties: {
      id: uuid,
      type: {
        type: "string",
        enum: [
          "submitted",
          "under_review",
          "approved",
          "rejected",
          "resubmitted",
        ],
      },
      note: nullable({ type: "string" }),
      createdAt: {
        ...dateTime,
        description: "Horário do evento (ex.: Em análise às 13h30).",
      },
    },
  },
  Storefront: {
    type: "object",
    properties: {
      storeName: { type: "string" },
      bio: { type: "string" },
      city: nullable({ type: "string" }),
      materials: { type: "array", items: { type: "string" } },
      avatarKey: nullable({ type: "string" }),
      avatarUrl: nullable({ type: "string", format: "uri" }),
      coverKey: nullable({ type: "string" }),
      coverUrl: nullable({ type: "string", format: "uri" }),
    },
  },
  SellerApplication: {
    type: "object",
    properties: {
      id: uuid,
      userId: uuid,
      protocol: nullable({
        type: "string",
        example: "SV-2026-000123",
        description: "Gerado ao enviar; nulo no rascunho.",
      }),
      storeName: nullable({ type: "string", maxLength: 100 }),
      bio: nullable({ type: "string", maxLength: 2000 }),
      portfolioUrl: nullable({ type: "string", format: "uri" }),
      document: nullable({
        type: "string",
        example: "52998224725",
        description:
          "CPF (11 dígitos) ou CNPJ (14), só dígitos. Visível só ao dono e ao admin.",
      }),
      city: nullable({ type: "string", maxLength: 100 }),
      experience: nullable({ type: "string", maxLength: 2000 }),
      materials: { type: "array", items: { type: "string" }, maxItems: 10 },
      capacity: nullable({ type: "string", maxLength: 200 }),
      portfolioFiles: {
        type: "array",
        maxItems: 5,
        items: {
          type: "object",
          properties: {
            fileKey: { type: "string" },
            originalName: { type: "string" },
            contentType: { type: "string" },
            sizeBytes: { type: "integer" },
            downloadUrl: {
              type: "string",
              format: "uri",
              description:
                "URL assinada (15 min). Só vem nas respostas de uma solicitação (dono/admin), não na lista do admin.",
            },
          },
        },
      },
      status: {
        type: "string",
        enum: ["draft", "pending", "approved", "rejected"],
        description:
          "draft: rascunho (um por usuário). pending: enviada, em análise. approved / rejected: decidida.",
      },
      rejectionReason: nullable({ type: "string" }),
      submittedAt: nullable(dateTime),
      reviewedAt: nullable(dateTime),
      events: {
        type: "array",
        description: "Linha do tempo, do mais antigo para o mais recente.",
        items: ref("SellerApplicationEvent"),
      },
      user: {
        type: "object",
        properties: {
          id: uuid,
          name: { type: "string" },
          email: { type: "string", format: "email" },
          sellerAuthorized: { type: "boolean" },
        },
      },
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  AdminDigitalModel: {
    allOf: [
      ref("SellerDigitalModel"),
      {
        type: "object",
        properties: {
          seller: nullable({
            type: "object",
            properties: {
              id: uuid,
              name: { type: "string" },
              email: { type: "string", format: "email" },
              sellerAuthorized: { type: "boolean" },
            },
            storeName: { type: "string", nullable: true },
          }),
          submission: {
            type: "string",
            nullable: true,
            enum: ["first", "resubmission"],
            description:
              "Só em pending_review: primeiro envio ou reenvio após análise anterior.",
          },
        },
      },
    ],
  },
  SellerBalance: {
    type: "object",
    properties: {
      availableCents: {
        type: "integer",
        description: "Saldo liberado, pronto para repasse.",
      },
      pendingCents: {
        type: "integer",
        description: "Vendas ainda dentro do prazo de carência.",
      },
      paidOutCents: { type: "integer", description: "Total já repassado." },
      totalEarnedCents: { type: "integer" },
    },
  },
  SellerSale: {
    type: "object",
    properties: {
      id: uuid,
      digitalModel: {
        type: "object",
        properties: { id: uuid, title: { type: "string" } },
      },
      priceCents: { type: "integer" },
      commissionBps: {
        type: "integer",
        description: "Comissão da plataforma em pontos-base (1000 = 10%).",
      },
      platformFeeCents: { type: "integer" },
      sellerEarningCents: { type: "integer" },
      soldAt: dateTime,
      availableAt: dateTime,
      status: { type: "string", enum: ["pending", "available", "paid_out"] },
    },
  },
  PixKeyType: {
    type: "string",
    enum: ["cpf", "cnpj", "email", "phone", "random"],
  },
  PayoutSettings: {
    type: "object",
    properties: {
      pixKeyType: ref("PixKeyType"),
      pixKey: { type: "string" },
      updatedAt: dateTime,
    },
  },
  Payout: {
    type: "object",
    properties: {
      id: uuid,
      sellerId: uuid,
      amountCents: { type: "integer" },
      itemCount: { type: "integer" },
      pixKeyType: { type: "string" },
      pixKey: { type: "string" },
      note: nullable({ type: "string" }),
      paidAt: dateTime,
    },
  },
  PayoutSummaryRow: {
    type: "object",
    properties: {
      sellerId: uuid,
      name: { type: "string" },
      email: { type: "string", format: "email" },
      pixKeyType: nullable({ type: "string" }),
      pixKey: nullable({ type: "string" }),
      availableCents: { type: "integer" },
      pendingCents: { type: "integer" },
    },
    storeName: nullable({ type: "string" }),
    availableItems: {
      type: "integer",
      description: "Vendas já liberadas e não repassadas.",
    },
    availableOrders: {
      type: "integer",
      description: "Pedidos distintos dessas vendas.",
    },
    nextReleaseAt: nullable({
      type: "string",
      format: "date-time",
      description: "Quando o próximo item em carência é liberado.",
    }),
  },
};

// ---------- paths ----------
const reasonBody = jsonBody({
  type: "object",
  required: ["reason"],
  properties: { reason: { type: "string", maxLength: 500 } },
});

const idPath = [pathParam("id")];

export const marketplacePaths = {
  "/api/users/all": {
    get: {
      tags: ["Admin"],
      summary: "Lista usuários (paginada, com busca e filtros)",
      description:
        "Sempre paginada (padrão page=1, limit=20, máximo 100). search procura em nome e e-mail sem diferenciar maiúsculas; role filtra por perfil (customer = nem vendedor nem admin). Nunca traz o CPF.",
      security: bearer,
      parameters: [
        { name: "page", in: "query", schema: { type: "integer", minimum: 1 } },
        {
          name: "limit",
          in: "query",
          schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
        },
        {
          name: "search",
          in: "query",
          schema: { type: "string", maxLength: 100 },
        },
        {
          name: "role",
          in: "query",
          schema: { type: "string", enum: ["seller", "admin", "customer"] },
        },
        {
          name: "sort",
          in: "query",
          schema: {
            type: "string",
            enum: ["newest", "oldest", "name"],
            default: "newest",
          },
        },
      ],
      responses: {
        200: ok("Usuários", paginated(ref("User"))),
        400: invalid,
        401: unauthorized,
        403: forbiddenAdmin,
      },
    },
  },

  // ----- Catálogo -----
  "/api/categories": {
    get: {
      tags: ["Catalog"],
      summary: "Lista as categorias",
      description:
        "Já vem na ordem de exibição (Header e Home usam as primeiras).",
      responses: { 200: ok("Categorias", dataList(ref("Category"))) },
    },
  },
  "/api/digital-models": {
    get: {
      tags: ["Catalog"],
      summary: "Catálogo público de modelos publicados",
      description:
        "Só retorna modelos com status published de vendedores autorizados. Parâmetros inválidos são ignorados.",
      parameters: [
        {
          name: "search",
          in: "query",
          schema: { type: "string" },
          description: "Busca no título e na descrição.",
        },
        {
          name: "category",
          in: "query",
          schema: { type: "string" },
          description:
            "Slug de uma ou mais categorias, separados por vírgula (ex.: miniaturas,cosplay). Retorna modelos de qualquer uma delas (máx. 10).",
        },
        {
          name: "minPrice",
          in: "query",
          schema: { type: "integer", minimum: 0 },
          description: "Preço mínimo em centavos.",
        },
        {
          name: "maxPrice",
          in: "query",
          schema: { type: "integer", minimum: 0 },
          description: "Preço máximo em centavos.",
        },
        {
          name: "sort",
          in: "query",
          schema: {
            type: "string",
            enum: ["newest", "oldest", "price_asc", "price_desc", "popular"],
            default: "newest",
          },
          description:
            "popular = mais curtidos (desempate pelos mais recentes); usado na Home.",
        },
        {
          name: "following",
          in: "query",
          schema: { type: "string", enum: ["true"] },
          description:
            "Só modelos de criadores que o usuário logado segue. Sem login: 401.",
        },
        ...pageParams,
      ],
      responses: { 200: ok("Modelos", paginated(ref("DigitalModel"))) },
    },
    post: {
      tags: ["Seller"],
      summary: "Cria um modelo (começa como rascunho)",
      description:
        "O arquivo precisa ter sido enviado antes em POST /api/uploads/model, e a thumbnail em POST /api/uploads/thumbnail, pelo mesmo vendedor.",
      security: bearer,
      requestBody: jsonBody({
        type: "object",
        required: ["title", "description", "priceCents", "fileKey"],
        properties: {
          title: { type: "string", maxLength: 150 },
          description: { type: "string" },
          priceCents: { type: "integer", minimum: 0 },
          fileKey: { type: "string", example: "models/3f1c....stl" },
          thumbnailKey: {
            type: "string",
            example: "thumbnails/7a2d....png",
            description: "Chave devolvida pelo upload da thumbnail.",
          },
          categoryIds: { type: "array", items: uuid },
        },
      }),
      responses: {
        201: ok("Modelo criado", data(ref("SellerDigitalModel"))),
        400: { description: "Dados inválidos ou arquivo que não é seu" },
        401: unauthorized,
        403: forbiddenSeller,
        409: conflict("Arquivo já usado por outro modelo"),
      },
    },
  },
  "/api/digital-models/mine": {
    get: {
      tags: ["Seller"],
      summary: "Lista os modelos do vendedor, em todos os status",
      security: bearer,
      responses: {
        200: ok("Modelos", dataList(ref("SellerDigitalModel"))),
        401: unauthorized,
        403: forbiddenSeller,
      },
    },
  },
  "/api/digital-models/{id}": {
    get: {
      tags: ["Catalog"],
      summary: "Detalhe de um modelo publicado",
      parameters: idPath,
      responses: {
        200: ok("Modelo", data(ref("DigitalModel"))),
        404: notFound("Modelo"),
      },
    },
    patch: {
      tags: ["Seller"],
      summary: "Edita um modelo ou muda o status",
      description:
        "O vendedor só pode usar os status draft, pending_review e archived; publicar é decisão da moderação. Alterar título, descrição, arquivo ou thumbnail de um modelo publicado o devolve para pending_review.",
      security: bearer,
      parameters: idPath,
      requestBody: jsonBody({
        type: "object",
        properties: {
          title: { type: "string", maxLength: 150 },
          description: { type: "string" },
          priceCents: { type: "integer", minimum: 0 },
          fileKey: { type: "string" },
          thumbnailKey: { type: "string", nullable: true },
          status: {
            type: "string",
            enum: ["draft", "pending_review", "archived"],
          },
          categoryIds: { type: "array", items: uuid },
        },
      }),
      responses: {
        200: ok("Modelo atualizado", data(ref("SellerDigitalModel"))),
        400: invalid,
        401: unauthorized,
        403: { description: "Modelo de outro vendedor" },
        404: notFound("Modelo"),
        409: conflict("Mudança de status não permitida"),
      },
    },
    delete: {
      tags: ["Seller"],
      summary: "Arquiva um modelo",
      security: bearer,
      parameters: idPath,
      responses: {
        204: { description: "Modelo arquivado" },
        401: unauthorized,
        403: { description: "Modelo de outro vendedor" },
        404: notFound("Modelo"),
      },
    },
  },
  "/api/digital-models/{id}/download": {
    get: {
      tags: ["Library"],
      summary: "Gera a URL de download de um modelo",
      description:
        "Permitido ao autor e a quem tem um pedido pago com o modelo.",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("URL pré-assinada", data(ref("DownloadAuthorization"))),
        401: unauthorized,
        403: { description: "Modelo não adquirido" },
        404: notFound("Modelo"),
      },
    },
  },
  "/api/digital-models/{id}/preview": {
    get: {
      tags: ["Catalog"],
      summary: "Gera a URL do arquivo para a visualização 3D",
      description:
        "Pública, só para modelos publicados em STL, OBJ ou 3MF. O arquivo entregue é o original.",
      parameters: idPath,
      responses: {
        200: ok("URL pré-assinada", data(ref("ModelPreview"))),
        400: { description: "Identificador inválido" },
        404: notFound("Modelo publicado com visualização 3D"),
        422: { description: "Arquivo grande demais para a visualização" },
        429: { description: "Muitas visualizações" },
        503: { description: "Armazenamento de arquivos indisponível" },
      },
    },
  },

  // ----- Carrinho -----
  "/api/cart": {
    get: {
      tags: ["Cart"],
      summary: "Carrinho do usuário",
      security: bearer,
      responses: { 200: ok("Carrinho", data(ref("Cart"))), 401: unauthorized },
    },
    delete: {
      tags: ["Cart"],
      summary: "Esvazia o carrinho",
      security: bearer,
      responses: {
        200: ok("Carrinho vazio", data(ref("Cart"))),
        401: unauthorized,
      },
    },
  },
  "/api/cart/items": {
    post: {
      tags: ["Cart"],
      summary: "Adiciona um modelo ao carrinho",
      security: bearer,
      requestBody: jsonBody({
        type: "object",
        required: ["digitalModelId"],
        properties: { digitalModelId: uuid },
      }),
      responses: {
        201: ok("Carrinho atualizado", data(ref("Cart"))),
        400: { description: "Modelo indisponível, próprio ou já no carrinho" },
        401: unauthorized,
        404: notFound("Modelo"),
        409: conflict("Você já possui este modelo"),
      },
    },
  },
  "/api/cart/items/{id}": {
    delete: {
      tags: ["Cart"],
      summary: "Remove um item do carrinho",
      security: bearer,
      parameters: [pathParam("id", "Id do item do carrinho")],
      responses: {
        200: ok("Carrinho atualizado", data(ref("Cart"))),
        401: unauthorized,
        404: notFound("Item"),
      },
    },
  },

  // ----- Pedidos -----
  "/api/orders": {
    post: {
      tags: ["Orders"],
      summary: "Cria um pedido a partir do carrinho",
      description:
        "Cancela automaticamente o pedido pendente anterior do usuário: só existe um pedido pendente por vez. " +
        "Com couponCode, o cupom é validado de novo (e travado) na criação; o desconto sai da margem da plataforma e os ganhos dos vendedores seguem no preço cheio.",
      security: bearer,
      requestBody: {
        required: false,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                couponCode: {
                  type: "string",
                  nullable: true,
                  example: "BEMVINDO10",
                  description:
                    "Opcional; não diferencia maiúsculas de minúsculas.",
                },
              },
            },
          },
        },
      },
      responses: {
        201: ok("Pedido criado", data(ref("Order"))),
        400: {
          description:
            "Carrinho vazio, item indisponível ou cupom inválido/expirado/abaixo do mínimo",
        },
        409: conflict(
          "Você já possui um dos modelos, ou o cupom esgotou / já foi usado por você",
        ),
        401: unauthorized,
      },
    },
  },
  "/api/orders/mine": {
    get: {
      tags: ["Orders"],
      summary: "Pedidos do usuário",
      security: bearer,
      responses: {
        200: ok("Pedidos", dataList(ref("Order"))),
        401: unauthorized,
      },
    },
  },
  "/api/orders/{id}": {
    get: {
      tags: ["Orders"],
      summary: "Detalhe de um pedido",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("Pedido", data(ref("Order"))),
        401: unauthorized,
        403: { description: "Pedido de outro usuário" },
        404: notFound("Pedido"),
      },
    },
  },
  "/api/orders/{id}/cancel": {
    post: {
      tags: ["Orders"],
      summary: "Cancela um pedido que ainda não foi pago",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("Pedido cancelado", data(ref("Order"))),
        400: { description: "Pedido já pago" },
        401: unauthorized,
        403: { description: "Pedido de outro usuário" },
        404: notFound("Pedido"),
      },
    },
  },

  // ----- Pagamentos -----
  "/api/payments/checkout-session": {
    post: {
      tags: ["Payments"],
      summary: "Cria (ou reaproveita) a sessão de pagamento de um pedido",
      description:
        "Devolve a URL do Stripe Checkout. O pedido só vira pago pelo webhook do Stripe, nunca por esta chamada.",
      security: bearer,
      requestBody: jsonBody({
        type: "object",
        required: ["orderId"],
        properties: { orderId: uuid },
      }),
      responses: {
        200: ok("Sessão", data(ref("OrderCheckoutSession"))),
        400: { description: "Pedido cancelado ou valor mínimo não atingido" },
        401: unauthorized,
        403: { description: "Pedido de outro usuário" },
        404: notFound("Pedido"),
        409: conflict("Pedido já pago, em processamento ou item indisponível"),
      },
    },
  },
  "/api/payments/order/{orderId}": {
    get: {
      tags: ["Payments"],
      summary: "Pagamento de um pedido",
      security: bearer,
      parameters: [pathParam("orderId")],
      responses: {
        200: ok("Pagamento", data(ref("Payment"))),
        401: unauthorized,
        403: { description: "Pedido de outro usuário" },
        404: notFound("Pagamento"),
      },
    },
  },
  "/api/webhooks/stripe": {
    post: {
      tags: ["Webhooks"],
      summary: "Eventos do Stripe",
      description:
        "Chamado apenas pelo Stripe, com o corpo cru assinado (cabeçalho stripe-signature). Trata checkout.session.completed, async_payment_succeeded, async_payment_failed e expired, para pedidos de compra e solicitações de impressão.",
      requestBody: {
        required: true,
        content: { "application/json": { schema: { type: "object" } } },
      },
      responses: {
        200: ok("Evento recebido", {
          type: "object",
          properties: { received: { type: "boolean" } },
        }),
        400: { description: "Assinatura ausente ou inválida" },
      },
    },
  },

  // ----- Biblioteca -----
  "/api/purchases": {
    get: {
      tags: ["Library"],
      summary: "Biblioteca: modelos comprados",
      security: bearer,
      responses: {
        200: ok("Modelos adquiridos", dataList(ref("LibraryItem"))),
        401: unauthorized,
      },
    },
  },

  // ----- Impressão 3D -----
  "/api/print-requests/estimate": {
    post: {
      tags: ["Print"],
      summary: "Estimativa automática de preço",
      description:
        "Com digitalModelId ou customFileKey, o preço usa o volume da análise do arquivo, já com a escala (scalePercent ou targetHeightMm, não os dois). Sem arquivo, vale a fórmula por material.",
      security: bearer,
      requestBody: jsonBody({
        type: "object",
        required: ["material"],
        properties: {
          material: ref("PrintMaterial"),
          digitalModelId: uuid,
          customFileKey: { type: "string", example: "print-files/9a0b....stl" },
          scalePercent: { type: "number", minimum: 10, maximum: 1000 },
          targetHeightMm: {
            type: "number",
            description: "Altura final (eixo Z) desejada, em mm.",
          },
          infillPercentage: {
            type: "integer",
            minimum: 10,
            maximum: 100,
            default: 20,
          },
          layerHeightMm: {
            type: "number",
            minimum: 0.05,
            maximum: 0.4,
            default: 0.2,
            description: "No máximo 2 casas decimais.",
          },
          quantity: { type: "integer", minimum: 1, maximum: 100, default: 1 },
        },
      }),
      responses: {
        200: ok("Estimativa", data(ref("PrintEstimate"))),
        400: invalid,
        401: unauthorized,
      },
    },
  },
  "/api/print-requests": {
    post: {
      tags: ["Print"],
      summary: "Cria uma solicitação de impressão",
      description:
        "Informe digitalModelId (modelo que o usuário comprou ou é autor) ou customFileKey (arquivo enviado em POST /api/uploads/print-file).",
      security: bearer,
      requestBody: jsonBody({
        type: "object",
        required: ["material"],
        description:
          "Destino: addressId (endereço cadastrado), address (endereço completo) ou, por compatibilidade, shippingAddress em texto. O pedido guarda uma cópia do destino.",
        properties: {
          addressId: uuid,
          address: ref("AddressInput"),
          digitalModelId: uuid,
          customFileKey: { type: "string", example: "print-files/9a0b....stl" },
          material: ref("PrintMaterial"),
          color: { type: "string", maxLength: 50, default: "Preto" },
          infillPercentage: { type: "integer", minimum: 10, maximum: 100 },
          layerHeightMm: { type: "number", minimum: 0.05, maximum: 0.4 },
          quantity: { type: "integer", minimum: 1, maximum: 100 },
          notes: { type: "string" },
          shippingAddress: { type: "string" },
          scalePercent: { type: "number", minimum: 10, maximum: 1000 },
          targetHeightMm: { type: "number" },
        },
      }),
      responses: {
        201: ok("Solicitação criada", data(ref("PrintRequest"))),
        400: invalid,
        401: unauthorized,
        403: { description: "Modelo que o usuário não adquiriu" },
        404: notFound("Modelo"),
      },
    },
  },
  "/api/print-requests/mine": {
    get: {
      tags: ["Print"],
      summary: "Solicitações do usuário",
      security: bearer,
      responses: {
        200: ok("Solicitações", dataList(ref("PrintRequest"))),
        401: unauthorized,
      },
    },
  },
  "/api/print-requests/{id}": {
    get: {
      tags: ["Print"],
      summary: "Detalhe de uma solicitação",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("Solicitação", data(ref("PrintRequest"))),
        401: unauthorized,
        403: { description: "Solicitação de outro usuário" },
        404: notFound("Solicitação"),
      },
    },
  },
  "/api/print-requests/{id}/checkout-session": {
    post: {
      tags: ["Print"],
      summary: "Cria (ou reaproveita) a sessão de pagamento da impressão",
      description:
        "Só vale para solicitações com status quoted. Cobra o quotedPriceCents definido pela operação.",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("Sessão", data(ref("PrintCheckoutSession"))),
        401: unauthorized,
        403: { description: "Solicitação de outro usuário" },
        404: notFound("Solicitação"),
        409: conflict("Ainda não cotada, já paga ou em processamento"),
      },
    },
  },
  "/api/print-requests/{id}/cancel": {
    patch: {
      tags: ["Print"],
      summary: "Cancela uma solicitação (apenas requested ou quoted)",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("Solicitação cancelada", data(ref("PrintRequest"))),
        400: { description: "Solicitação já paga ou em produção" },
        401: unauthorized,
        403: { description: "Solicitação de outro usuário" },
        404: notFound("Solicitação"),
      },
    },
  },

  // ----- Uploads -----
  "/api/uploads/model": {
    post: {
      tags: ["Uploads"],
      summary:
        "Envia o arquivo de um modelo (STL, OBJ, 3MF ou ZIP, até 250 MB)",
      security: bearer,
      requestBody: multipartFile("Arquivo do modelo"),
      responses: {
        201: ok(
          "Arquivo enviado",
          data({
            type: "object",
            properties: { fileKey: { type: "string" } },
          }),
        ),
        400: { description: "Tipo ou conteúdo do arquivo inválido" },
        429: uploadLimit,
        401: unauthorized,
        403: forbiddenSeller,
      },
    },
  },
  "/api/uploads/thumbnail": {
    post: {
      tags: ["Uploads"],
      summary: "Envia a thumbnail de um modelo (PNG, JPG ou WebP, até 10 MB)",
      security: bearer,
      requestBody: multipartFile("Imagem"),
      responses: {
        201: ok(
          "Imagem enviada",
          data({
            type: "object",
            properties: {
              fileKey: { type: "string" },
              thumbnailUrl: { type: "string", format: "uri" },
            },
          }),
        ),
        400: { description: "Tipo ou conteúdo do arquivo inválido" },
        429: uploadLimit,
        401: unauthorized,
        403: forbiddenSeller,
      },
    },
  },
  "/api/uploads/avatar": {
    post: {
      tags: ["Uploads"],
      summary: "Envia a foto de perfil (PNG, JPG ou WebP, até 2 MB)",
      description:
        "Qualquer usuário logado. Use a fileKey em PATCH /api/users/me (avatarKey); o vendedor também pode usá-la em PUT /api/seller/storefront (é a mesma foto). A imagem fica na pasta pública do storage.",
      security: bearer,
      requestBody: multipartFile("Imagem"),
      responses: {
        201: ok(
          "Imagem enviada",
          data({
            type: "object",
            properties: {
              fileKey: { type: "string" },
              url: { type: "string", format: "uri" },
            },
          }),
        ),
        400: { description: "Tipo, tamanho ou conteúdo do arquivo inválido" },
        429: uploadLimit,
        401: unauthorized,
        403: forbiddenSeller,
      },
    },
  },
  "/api/uploads/cover": {
    post: {
      tags: ["Uploads"],
      summary: "Envia a capa da vitrine (PNG, JPG ou WebP, até 5 MB)",
      description:
        "Use a fileKey em PUT /api/seller/storefront (coverKey). A imagem fica na pasta pública do storage.",
      security: bearer,
      requestBody: multipartFile("Imagem"),
      responses: {
        201: ok(
          "Imagem enviada",
          data({
            type: "object",
            properties: {
              fileKey: { type: "string" },
              url: { type: "string", format: "uri" },
            },
          }),
        ),
        400: { description: "Tipo, tamanho ou conteúdo do arquivo inválido" },
        429: uploadLimit,
        401: unauthorized,
      },
    },
  },
  "/api/uploads/print-file": {
    post: {
      tags: ["Uploads"],
      summary: "Envia um arquivo para impressão (qualquer usuário logado)",
      description:
        "STL, OBJ e 3MF são analisados no servidor (dimensões, volume, malha, partes); ZIP ou arquivo ilegível voltam com analysis null.",
      security: bearer,
      requestBody: multipartFile(
        "Arquivo para imprimir (STL, OBJ, 3MF ou ZIP)",
      ),
      responses: {
        201: ok(
          "Arquivo enviado",
          data({
            type: "object",
            properties: {
              fileKey: { type: "string" },
              analysis: nullable(ref("MeshAnalysis")),
            },
          }),
        ),
        400: { description: "Tipo ou conteúdo do arquivo inválido" },
        429: uploadLimit,
        422: { description: "Malha grande ou complexa demais para analisar" },
        401: unauthorized,
      },
    },
  },

  // ----- Frete -----
  "/api/shipping/quote": {
    get: {
      tags: ["Shipping"],
      summary: "Frete e prazo para a UF de destino",
      security: bearer,
      parameters: [
        {
          name: "state",
          in: "query",
          required: true,
          schema: { type: "string", example: "SP" },
        },
      ],
      responses: {
        200: ok("Frete da região", data(ref("ShippingQuote"))),
        400: invalid,
        401: unauthorized,
        422: { description: "Região sem entrega no momento" },
      },
    },
  },
  "/api/admin/activity": {
    get: {
      tags: ["Admin"],
      summary: "Atividade recente: histórico de ações dos administradores",
      description:
        "Mais recentes primeiro. Cada item traz o texto pronto em pt-BR (summary), o autor, o alvo e metadata não sensível (motivo, valores, antes/depois). O histórico começa no deploy: ações anteriores não foram registradas.",
      security: bearer,
      parameters: [
        { name: "page", in: "query", schema: { type: "integer", minimum: 1 } },
        {
          name: "limit",
          in: "query",
          schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
        },
        {
          name: "action",
          in: "query",
          schema: { type: "string", example: "report.reviewed" },
        },
        {
          name: "targetType",
          in: "query",
          schema: { type: "string", example: "print_request" },
        },
        {
          name: "targetId",
          in: "query",
          schema: { type: "string", format: "uuid" },
        },
        {
          name: "actorId",
          in: "query",
          schema: { type: "string", format: "uuid" },
        },
        {
          name: "from",
          in: "query",
          schema: { type: "string", format: "date-time" },
        },
        {
          name: "to",
          in: "query",
          schema: { type: "string", format: "date-time" },
        },
      ],
      responses: {
        200: ok(
          "Atividade",
          paginated({
            type: "object",
            properties: {
              id: uuid,
              action: { type: "string", example: "model.approved" },
              summary: { type: "string", example: "Modelo aprovado" },
              actor: nullable({
                type: "object",
                properties: { id: uuid, name: { type: "string" } },
              }),
              targetType: { type: "string" },
              targetId: nullable(uuid),
              metadata: { type: "object" },
              createdAt: dateTime,
            },
          }),
        ),
        400: invalid,
        401: unauthorized,
        403: forbiddenAdmin,
      },
    },
  },
  "/api/admin/queue-assignments/{targetType}/{targetId}": {
    put: {
      tags: ["Admin"],
      summary: "Atribui, reatribui ou libera um item das filas do admin",
      description:
        'assigneeId: id de um administrador, "me" (assumir) ou null (liberar). Só itens ainda na fila (solicitação e denúncia pendentes, impressão aguardando cotação). Cada ação entra na atividade recente.',
      security: bearer,
      parameters: [
        pathParam(
          "targetType",
          "seller_application, content_report ou print_request",
        ),
        pathParam("targetId", "Id do item"),
      ],
      requestBody: jsonBody({
        type: "object",
        required: ["assigneeId"],
        properties: {
          assigneeId: {
            oneOf: [
              { type: "string", format: "uuid" },
              { type: "string", enum: ["me"] },
            ],
            nullable: true,
          },
        },
      }),
      responses: {
        200: ok("Responsável atualizado"),
        400: invalid,
        401: unauthorized,
        403: forbiddenAdmin,
        404: { description: "Item ou responsável não encontrado" },
        409: { description: "O item já foi resolvido" },
      },
    },
  },
  "/api/admin/overview": {
    get: {
      tags: ["Admin"],
      summary:
        "Números do painel: totais e as 3 pendências mais antigas de cada fila",
      description:
        "Substitui várias listas: os totais vêm de COUNT no banco. prints.byStatus traz todos os status (zero incluído). Solicitações em rascunho não contam. Os itens das filas (solicitações, denúncias e impressões) vêm ordenados por prioridade (high, deadline, normal) e depois pelo mais antigo, com `priority`, `dueAt` e `assignee`. Prioridade: alta = vencido (idade >= SLA da fila) ou, em denúncias, motivo grave (sexual, hate, abusive) ou 3+ denúncias pendentes no mesmo alvo; deadline = idade >= 75% do SLA; normal = o resto. SLAs: QUEUE_SLA_*_HOURS.",
      security: bearer,
      responses: {
        200: ok(
          "Painel",
          data({
            type: "object",
            properties: {
              applications: {
                type: "object",
                properties: {
                  total: { type: "integer" },
                  items: { type: "array", items: { type: "object" } },
                },
              },
              reports: {
                type: "object",
                properties: {
                  total: { type: "integer" },
                  items: { type: "array", items: { type: "object" } },
                },
              },
              prints: {
                type: "object",
                properties: {
                  byStatus: {
                    type: "object",
                    additionalProperties: { type: "integer" },
                  },
                  items: { type: "array", items: { type: "object" } },
                },
              },
              models: {
                type: "object",
                properties: {
                  total: { type: "integer" },
                  items: { type: "array", items: { type: "object" } },
                },
              },
              users: {
                type: "object",
                properties: {
                  total: { type: "integer" },
                  sellers: { type: "integer" },
                  admins: { type: "integer" },
                },
              },
            },
          }),
        ),
        401: unauthorized,
        403: forbiddenAdmin,
      },
    },
  },
  "/api/admin/shipping-rates": {
    get: {
      tags: ["Admin"],
      summary: "Tarifas de frete por região",
      security: bearer,
      responses: {
        200: ok("Tarifas", dataList(ref("ShippingRate"))),
        401: unauthorized,
        403: forbiddenAdmin,
      },
    },
  },
  "/api/admin/shipping-rates/{region}": {
    patch: {
      tags: ["Admin"],
      summary: "Altera valor, prazo ou disponibilidade de uma região",
      security: bearer,
      parameters: [pathParam("region", "N, NE, CO, SE ou S")],
      requestBody: jsonBody({
        type: "object",
        properties: {
          priceCents: { type: "integer", minimum: 0 },
          deliveryDays: { type: "integer", minimum: 1, maximum: 90 },
          active: { type: "boolean" },
        },
      }),
      responses: {
        200: ok("Tarifa atualizada", data(ref("ShippingRate"))),
        400: invalid,
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Tarifa"),
      },
    },
  },

  // ----- Endereços -----
  "/api/addresses": {
    get: {
      tags: ["Addresses"],
      summary: "Endereços do usuário (principal primeiro)",
      security: bearer,
      responses: {
        200: ok("Endereços", dataList(ref("Address"))),
        401: unauthorized,
      },
    },
    post: {
      tags: ["Addresses"],
      summary: "Cadastra um endereço (até 10 por usuário)",
      description:
        "O primeiro endereço vira o principal. isDefault true troca o principal.",
      security: bearer,
      requestBody: jsonBody(ref("AddressInput")),
      responses: {
        201: ok("Endereço criado", data(ref("Address"))),
        400: invalid,
        401: unauthorized,
      },
    },
  },
  "/api/addresses/{id}": {
    patch: {
      tags: ["Addresses"],
      summary: "Edita um endereço (só os campos enviados)",
      security: bearer,
      parameters: [pathParam("id", "Id do endereço")],
      requestBody: jsonBody(ref("AddressInput")),
      responses: {
        200: ok("Endereço atualizado", data(ref("Address"))),
        400: invalid,
        401: unauthorized,
        404: notFound("Endereço"),
      },
    },
    delete: {
      tags: ["Addresses"],
      summary: "Remove um endereço (apagar o principal promove outro)",
      description:
        "Pedidos já feitos guardam uma cópia do destino e não mudam.",
      security: bearer,
      parameters: [pathParam("id", "Id do endereço")],
      responses: {
        204: { description: "Removido" },
        401: unauthorized,
        404: notFound("Endereço"),
      },
    },
  },
  "/api/addresses/cep/{cep}": {
    get: {
      tags: ["Addresses"],
      summary: "Preenche rua, bairro, cidade e UF pelo CEP (ViaCEP)",
      description:
        "502 quando o serviço de CEP está fora do ar: o cliente deve deixar preencher à mão. Limitado por usuário (CEP_LOOKUP_RATE_LIMIT).",
      security: bearer,
      parameters: [
        {
          name: "cep",
          in: "path",
          required: true,
          schema: { type: "string", example: "01310-100" },
        },
      ],
      responses: {
        200: ok(
          "Endereço do CEP",
          data({
            type: "object",
            properties: {
              cep: { type: "string" },
              street: { type: "string" },
              district: { type: "string" },
              city: { type: "string" },
              state: { type: "string" },
            },
          }),
        ),
        400: invalid,
        404: notFound("CEP"),
        429: { description: "Muitas consultas" },
        502: { description: "Serviço de CEP indisponível" },
      },
    },
  },

  // ----- Solicitações de vendedor -----
  "/api/seller-applications": {
    post: {
      tags: ["SellerApplications"],
      summary: "Solicita autorização para vender (salva e envia de uma vez)",
      description:
        "Equivale a PUT /draft + POST /{id}/submit. Exige nome da loja, apresentação, CPF/CNPJ e cidade.",
      security: bearer,
      requestBody: jsonBody(ref("SellerApplicationInput")),
      responses: {
        201: ok("Solicitação criada", data(ref("SellerApplication"))),
        400: {
          description:
            "Dados inválidos, já é vendedor ou já há solicitação pendente",
        },
        401: unauthorized,
      },
    },
    get: {
      tags: ["Admin"],
      summary: "Lista solicitações de vendedor",
      security: bearer,
      parameters: [
        {
          name: "status",
          in: "query",
          schema: { type: "string", enum: ["pending", "approved", "rejected"] },
          description: "Rascunhos nunca aparecem na fila do admin.",
        },
      ],
      responses: {
        200: ok("Solicitações", dataList(ref("SellerApplication"))),
        401: unauthorized,
        403: forbiddenAdmin,
      },
    },
  },
  "/api/seller-applications/draft": {
    put: {
      tags: ["SellerApplications"],
      summary: 'Salva o rascunho ("salvar e continuar depois")',
      description:
        "Cria o rascunho do usuário ou atualiza o que já existe, só nos campos enviados. Um rascunho por usuário.",
      security: bearer,
      requestBody: jsonBody(ref("SellerApplicationInput")),
      responses: {
        200: ok("Rascunho salvo", data(ref("SellerApplication"))),
        400: {
          description:
            "Campo inválido, arquivo que não é do usuário, mais de 5 anexos, já é vendedor ou já há solicitação pendente",
        },
        401: unauthorized,
      },
    },
  },
  "/api/seller-applications/{id}/submit": {
    post: {
      tags: ["SellerApplications"],
      summary: "Envia o rascunho para análise",
      description:
        'Valida os campos obrigatórios (nome da loja, apresentação, CPF/CNPJ e cidade), gera o protocolo sequencial e registra o evento "submitted" (ou "resubmitted", se houve reprovação antes).',
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("Solicitação enviada", data(ref("SellerApplication"))),
        400: {
          description:
            "Faltam campos obrigatórios ou já há solicitação pendente",
        },
        401: unauthorized,
        404: notFound("Rascunho"),
      },
    },
  },
  "/api/seller-applications/{id}/start-review": {
    patch: {
      tags: ["Admin"],
      summary: 'Marca a solicitação como "Em análise"',
      description:
        "Registra o evento com horário para a linha do tempo; a solicitação continua pending. Idempotente.",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("Em análise", data(ref("SellerApplication"))),
        400: { description: "A solicitação não está pendente" },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Solicitação"),
      },
    },
  },
  "/api/uploads/portfolio": {
    post: {
      tags: ["Uploads"],
      summary: "Envia um anexo do portfólio da solicitação de venda",
      description:
        "Qualquer usuário logado. Imagem (PNG, JPG, WEBP) ou PDF de até 10 MB; o conteúdo é conferido. Use a fileKey em portfolioFileKeys.",
      security: bearer,
      requestBody: multipartFile("Imagem ou PDF do portfólio"),
      responses: {
        201: ok(
          "Arquivo enviado",
          data({
            type: "object",
            properties: {
              fileKey: { type: "string" },
              originalName: { type: "string" },
              sizeBytes: { type: "integer" },
            },
          }),
        ),
        400: { description: "Tipo, tamanho ou conteúdo do arquivo inválido" },
        429: uploadLimit,
        401: unauthorized,
      },
    },
  },
  "/api/seller-applications/mine": {
    get: {
      tags: ["SellerApplications"],
      summary: "Solicitações do usuário",
      security: bearer,
      responses: {
        200: ok("Solicitações", dataList(ref("SellerApplication"))),
        401: unauthorized,
      },
    },
  },
  "/api/seller-applications/{id}": {
    get: {
      tags: ["Admin"],
      summary: "Detalhe de uma solicitação",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("Solicitação", data(ref("SellerApplication"))),
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Solicitação"),
      },
    },
  },
  "/api/seller-applications/{id}/approve": {
    patch: {
      tags: ["Admin"],
      summary: "Aprova a solicitação e autoriza o usuário a vender",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("Aprovada", data(ref("SellerApplication"))),
        400: { description: "Já aprovada" },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Solicitação"),
      },
    },
  },
  "/api/seller-applications/{id}/reject": {
    patch: {
      tags: ["Admin"],
      summary: "Rejeita a solicitação",
      security: bearer,
      parameters: idPath,
      requestBody: jsonBody(
        {
          type: "object",
          properties: { rejectionReason: { type: "string" } },
        },
        false,
      ),
      responses: {
        200: ok("Rejeitada", data(ref("SellerApplication"))),
        400: { description: "Já aprovada" },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Solicitação"),
      },
    },
  },

  // ----- Painel do vendedor -----
  "/api/seller/balance": {
    get: {
      tags: ["Seller"],
      summary: "Saldo do vendedor (disponível, em carência e já repassado)",
      security: bearer,
      responses: {
        200: ok("Saldo", data(ref("SellerBalance"))),
        401: unauthorized,
      },
    },
  },
  "/api/seller/sales": {
    get: {
      tags: ["Seller"],
      summary: "Vendas do vendedor, com comissão e ganho por item",
      security: bearer,
      parameters: pageParams,
      responses: {
        200: ok("Vendas", paginated(ref("SellerSale"))),
        401: unauthorized,
      },
    },
  },
  "/api/seller/payouts": {
    get: {
      tags: ["Seller"],
      summary: "Histórico de repasses recebidos",
      security: bearer,
      parameters: pageParams,
      responses: {
        200: ok("Repasses", paginated(ref("Payout"))),
        401: unauthorized,
      },
    },
  },
  "/api/seller/storefront": {
    get: {
      tags: ["Seller"],
      summary: "Vitrine do vendedor (o que aparece no perfil público)",
      description:
        "Onde o vendedor ainda não editou, vale o que veio da solicitação aprovada.",
      security: bearer,
      responses: {
        200: ok("Vitrine", data({ $ref: "#/components/schemas/Storefront" })),
        401: unauthorized,
        403: forbiddenSeller,
      },
    },
    put: {
      tags: ["Seller"],
      summary: "Edita a vitrine (bio, cidade, materiais, avatar e capa)",
      description:
        "Todos os campos são opcionais. avatarKey e coverKey vêm de POST /api/uploads/avatar e /cover; null remove a imagem (e apaga o arquivo antigo).",
      security: bearer,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                bio: { type: "string", maxLength: 2000 },
                city: nullable({ type: "string", maxLength: 100 }),
                materials: {
                  type: "array",
                  maxItems: 10,
                  items: { type: "string", maxLength: 40 },
                },
                avatarKey: nullable({ type: "string" }),
                coverKey: nullable({ type: "string" }),
              },
            },
          },
        },
      },
      responses: {
        200: ok(
          "Vitrine atualizada",
          data({ $ref: "#/components/schemas/Storefront" }),
        ),
        400: { description: "Dados inválidos ou imagem que não é sua" },
        401: unauthorized,
        403: forbiddenSeller,
      },
    },
  },
  "/api/seller/payout-settings": {
    get: {
      tags: ["Seller"],
      summary: "Chave Pix cadastrada para receber repasses",
      security: bearer,
      responses: {
        200: ok("Chave Pix (ou null)", data(nullable(ref("PayoutSettings")))),
        401: unauthorized,
      },
    },
    put: {
      tags: ["Seller"],
      summary: "Cadastra ou troca a chave Pix",
      security: bearer,
      requestBody: jsonBody({
        type: "object",
        required: ["pixKeyType", "pixKey"],
        properties: {
          pixKeyType: ref("PixKeyType"),
          pixKey: {
            type: "string",
            description:
              "cpf (11 dígitos), cnpj (14), email, phone (+55DDDNÚMERO) ou random (UUID).",
          },
        },
      }),
      responses: {
        200: ok("Chave salva", data(ref("PayoutSettings"))),
        400: invalid,
        401: unauthorized,
      },
    },
  },

  // ----- Admin: moderação de modelos -----
  "/api/coupons/validate": {
    post: {
      tags: ["Orders"],
      summary: "Simula o desconto de um cupom sobre o carrinho atual",
      description:
        "Não grava nada. O cupom é validado de novo na criação do pedido. Limite por usuário configurável (COUPON_VALIDATE_RATE_LIMIT).",
      security: bearer,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["code"],
              properties: { code: { type: "string", example: "BEMVINDO10" } },
            },
          },
        },
      },
      responses: {
        200: ok(
          "Desconto calculado",
          data({
            type: "object",
            properties: {
              code: { type: "string" },
              type: { type: "string", enum: ["percent", "fixed"] },
              subtotalCents: { type: "integer" },
              discountCents: { type: "integer" },
              totalCents: { type: "integer" },
            },
          }),
        ),
        400: {
          description:
            "Carrinho vazio; cupom inexistente, inativo, expirado ou ainda não iniciado; abaixo do pedido mínimo; ou total final abaixo de R$ 0,50",
        },
        401: unauthorized,
        409: conflict("Cupom esgotado ou já usado por você"),
        429: { description: "Muitas tentativas de cupom" },
      },
    },
  },
  "/api/payments/options": {
    get: {
      tags: ["Payments"],
      summary: "O que o checkout pode prometer ao comprador",
      description:
        "installmentsEnabled = parcelamento do cartão ativo (STRIPE_INSTALLMENTS_ENABLED e cartão entre os métodos). As parcelas são escolhidas na página do Stripe.",
      security: bearer,
      responses: {
        200: ok(
          "Opções",
          data({
            type: "object",
            properties: { installmentsEnabled: { type: "boolean" } },
          }),
        ),
        401: unauthorized,
      },
    },
  },
  "/api/admin/coupons": {
    get: {
      tags: ["Admin"],
      summary: "Lista os cupons (com o número de usos ativos)",
      security: bearer,
      responses: {
        200: ok("Cupons", dataList(ref("Coupon"))),
        401: unauthorized,
        403: { description: "Apenas administradores" },
      },
    },
    post: {
      tags: ["Admin"],
      summary: "Cria um cupom",
      security: bearer,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["code", "type", "value"],
              properties: {
                code: { type: "string", example: "BEMVINDO10" },
                type: { type: "string", enum: ["percent", "fixed"] },
                value: {
                  type: "integer",
                  description: "percent: 1 a 100. fixed: centavos.",
                },
                minOrderCents: { type: "integer", default: 0 },
                maxRedemptions: { type: "integer", nullable: true },
                maxPerUser: { type: "integer", default: 1 },
                startsAt: {
                  type: "string",
                  format: "date-time",
                  nullable: true,
                },
                expiresAt: {
                  type: "string",
                  format: "date-time",
                  nullable: true,
                },
                active: { type: "boolean", default: true },
              },
            },
          },
        },
      },
      responses: {
        201: ok("Cupom criado", data(ref("Coupon"))),
        400: { description: "Dados inválidos" },
        401: unauthorized,
        403: { description: "Apenas administradores" },
        409: conflict("Já existe um cupom com este código"),
      },
    },
  },
  "/api/admin/coupons/{id}": {
    patch: {
      tags: ["Admin"],
      summary: "Altera ou desativa um cupom",
      description:
        "Parcial. O código não muda. Para parar de usar um cupom, envie active=false: ele não é apagado porque pode estar em pedidos.",
      security: bearer,
      parameters: idPath,
      requestBody: {
        required: true,
        content: { "application/json": { schema: { type: "object" } } },
      },
      responses: {
        200: ok("Cupom atualizado", data(ref("Coupon"))),
        400: { description: "Dados inválidos ou corpo vazio" },
        401: unauthorized,
        403: { description: "Apenas administradores" },
        404: notFound("Cupom"),
      },
    },
  },
  "/api/admin/support-requests": {
    get: {
      tags: ["Admin"],
      summary: "Caixa de suporte (mensagens do Fale com a Fabrix)",
      description:
        "Abertos vêm do mais antigo para o mais novo; os demais, do mais novo. q busca por nome, e-mail, nº do pedido ou protocolo (AJD-XXXXXXXX). " +
        "counts traz o total por status, respeitando q e subject.",
      security: bearer,
      parameters: [
        {
          name: "status",
          in: "query",
          schema: { type: "string", enum: ["open", "answered", "closed"] },
        },
        {
          name: "subject",
          in: "query",
          schema: {
            type: "string",
            enum: ["compras", "impressao", "conta", "vender", "outro"],
          },
        },
        { name: "q", in: "query", schema: { type: "string", maxLength: 100 } },
        ...pageParams,
      ],
      responses: {
        200: { description: "Chamados paginados, com excerpt e counts" },
        400: { description: "Filtro inválido" },
        401: unauthorized,
        403: forbiddenAdmin,
      },
    },
  },
  "/api/admin/support-requests/{id}": {
    get: {
      tags: ["Admin"],
      summary: "Detalhe do chamado, com a conta ligada e o histórico",
      security: bearer,
      parameters: idPath,
      responses: {
        200: { description: "Chamado com message, account e history" },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Chamado"),
      },
    },
    patch: {
      tags: ["Admin"],
      summary: "Muda o status do chamado",
      description:
        "Registra support_request.status_changed na auditoria (protocolo, de, para e observação). A resposta à pessoa é enviada por e-mail, fora da API.",
      security: bearer,
      parameters: idPath,
      requestBody: jsonBody({
        type: "object",
        required: ["status"],
        properties: {
          status: { type: "string", enum: ["open", "answered", "closed"] },
          note: { type: "string", nullable: true, maxLength: 500 },
        },
      }),
      responses: {
        200: { description: "Chamado atualizado" },
        400: { description: "Status ou observação inválidos" },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Chamado"),
        409: conflict("O chamado já está com esse status"),
      },
    },
  },
  "/api/admin/digital-models": {
    get: {
      tags: ["Admin"],
      summary: "Fila de moderação de modelos",
      security: bearer,
      description:
        "Fila e histórico da moderação. Sem status = pending_review; status=all = os quatro estados moderados. " +
        "q busca no título e no nome do criador ou da loja; category filtra pelo slug. counts traz o total por status " +
        "(respeitando q e category) e pendingOverdue, os em análise há mais de 48h desde o último envio.",
      parameters: [
        {
          name: "status",
          in: "query",
          schema: {
            type: "string",
            enum: [
              "all",
              "pending_review",
              "published",
              "rejected",
              "suspended",
            ],
            default: "pending_review",
          },
        },
        { name: "q", in: "query", schema: { type: "string", maxLength: 100 } },
        {
          name: "category",
          in: "query",
          schema: { type: "string", example: "iluminacao" },
        },
        {
          name: "sort",
          in: "query",
          schema: {
            type: "string",
            enum: ["oldest", "newest"],
            default: "oldest",
          },
        },
        ...pageParams,
      ],
      responses: {
        200: ok(
          "Modelos, paginação, counts e pendingOverdue",
          paginated(ref("AdminDigitalModel")),
        ),
        400: invalid,
        401: unauthorized,
        403: forbiddenAdmin,
      },
    },
  },
  "/api/admin/digital-models/{id}/file": {
    get: {
      tags: ["Admin"],
      summary: "URL para baixar o arquivo e revisá-lo",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok(
          "URL pré-assinada (15 min)",
          data({
            type: "object",
            properties: {
              digitalModelId: uuid,
              title: { type: "string" },
              downloadUrl: { type: "string", format: "uri" },
            },
          }),
        ),
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Modelo"),
      },
    },
  },
  "/api/admin/digital-models/{id}": {
    get: {
      tags: ["Admin"],
      summary: "Detalhe para a análise do modelo",
      description:
        "Modelo com loja do criador (joinedAt = aprovação da solicitação), arquivo (nome, tamanho, medidas e malha fechada vindos da análise do upload), " +
        "sellerStats (modelos publicados e denúncias procedentes contra o conteúdo do criador), openReports (denúncias pendentes contra o modelo) " +
        "e history (decisões registradas no audit log, da mais antiga para a mais nova).",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("Detalhe do modelo", data(ref("AdminDigitalModel"))),
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Modelo"),
      },
    },
  },
  "/api/admin/digital-models/{id}/approve": {
    patch: {
      tags: ["Admin"],
      summary: "Aprova e publica (pending_review para published)",
      security: bearer,
      parameters: idPath,
      requestBody: jsonBody(
        {
          type: "object",
          properties: {
            note: {
              type: "string",
              maxLength: 500,
              description:
                "Observação opcional enviada ao criador junto com a aprovação.",
            },
          },
        },
        false,
      ),
      responses: {
        200: ok("Modelo publicado", data(ref("AdminDigitalModel"))),
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Modelo"),
        409: conflict("Status incompatível com a ação"),
      },
    },
  },
  "/api/admin/digital-models/{id}/reject": {
    patch: {
      tags: ["Admin"],
      summary: "Reprova com motivo (pending_review para rejected)",
      security: bearer,
      parameters: idPath,
      requestBody: reasonBody,
      responses: {
        200: ok("Modelo reprovado", data(ref("AdminDigitalModel"))),
        400: { description: "Motivo ausente" },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Modelo"),
        409: conflict("Status incompatível com a ação"),
      },
    },
  },
  "/api/admin/digital-models/{id}/suspend": {
    patch: {
      tags: ["Admin"],
      summary: "Suspende um modelo publicado, com motivo",
      security: bearer,
      parameters: idPath,
      requestBody: reasonBody,
      responses: {
        200: ok("Modelo suspenso", data(ref("AdminDigitalModel"))),
        400: { description: "Motivo ausente" },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Modelo"),
        409: conflict("Status incompatível com a ação"),
      },
    },
  },
  "/api/admin/digital-models/{id}/restore": {
    patch: {
      tags: ["Admin"],
      summary: "Restaura um modelo suspenso",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("Modelo publicado", data(ref("AdminDigitalModel"))),
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Modelo"),
        409: conflict("Status incompatível com a ação"),
      },
    },
  },

  // ----- Admin: usuários -----
  "/api/admin/users": {
    get: {
      tags: ["Admin"],
      summary: "Lista usuários com busca e filtro de papel",
      description:
        "q busca em nome e e-mail. role: buyer (sem papel extra), applicant (solicitação pendente), seller, admin. Cada item traz hasPendingApplication e hasApprovedApplication.",
      security: bearer,
      parameters: [
        { name: "q", in: "query", schema: { type: "string", maxLength: 100 } },
        {
          name: "role",
          in: "query",
          schema: {
            type: "string",
            enum: ["buyer", "applicant", "seller", "admin"],
          },
        },
        ...pageParams,
      ],
      responses: {
        200: ok("Usuários", paginated({ type: "object" })),
        400: invalid,
        401: unauthorized,
        403: forbiddenAdmin,
      },
    },
  },
  "/api/admin/users/{userId}": {
    get: {
      tags: ["Admin"],
      summary: "Detalhe de um usuário para moderação",
      description:
        "Inclui a solicitação de vendedor mais recente, os 5 modelos mais novos, contagens de atividade e o histórico de moderação (notificações recebidas).",
      security: bearer,
      parameters: [pathParam("userId")],
      responses: {
        200: ok("Usuário", data({ type: "object" })),
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Usuário"),
      },
    },
  },

  // ----- Admin: bloqueio de conta -----
  "/api/admin/users/{userId}/block": {
    patch: {
      tags: ["Admin"],
      summary: "Bloqueia uma conta",
      description:
        "A pessoa não entra, não renova a sessão e perde as conexões em tempo real; se era vendedora, perde o papel e os modelos saem das vendas. Nada é apagado. Administradores não podem ser bloqueados (rebaixe antes) e ninguém bloqueia a própria conta. O motivo vai para a pessoa por e-mail e aparece quando ela tenta entrar.",
      security: bearer,
      parameters: [pathParam("userId")],
      requestBody: reasonBody,
      responses: {
        200: ok(
          "Conta bloqueada",
          data({
            type: "object",
            properties: {
              id: uuid,
              blockedAt: { type: "string", format: "date-time" },
            },
          }),
        ),
        400: {
          description: "Motivo ausente, conta de admin ou a própria conta",
        },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Usuário"),
        409: { description: "A conta já está bloqueada" },
      },
    },
  },
  "/api/admin/users/{userId}/unblock": {
    patch: {
      tags: ["Admin"],
      summary: "Desbloqueia uma conta",
      description:
        "Devolve o papel de vendedor se ele foi tirado pelo bloqueio. A observação (note, até 500 caracteres) é opcional e fica na atividade do admin.",
      security: bearer,
      parameters: [pathParam("userId")],
      requestBody: {
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: { note: { type: "string", maxLength: 500 } },
            },
          },
        },
      },
      responses: {
        200: ok(
          "Conta desbloqueada",
          data({
            type: "object",
            properties: {
              id: uuid,
              blockedAt: { type: "string", nullable: true },
            },
          }),
        ),
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Usuário"),
        409: { description: "A conta não está bloqueada" },
      },
    },
  },
  // ----- Admin: papel de administrador -----
  "/api/admin/users/{userId}/admin": {
    patch: {
      tags: ["Admin"],
      summary: "Promove ou rebaixa um administrador",
      description:
        "Um administrador não altera o próprio acesso. A decisão é gravada na atividade do admin e o usuário recebe uma notificação. A mudança vale na próxima requisição do usuário afetado.",
      security: bearer,
      parameters: [pathParam("userId")],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["isAdmin"],
              properties: { isAdmin: { type: "boolean" } },
            },
          },
        },
      },
      responses: {
        200: ok(
          "Acesso atualizado",
          data({
            type: "object",
            properties: { id: uuid, isAdmin: { type: "boolean" } },
          }),
        ),
        400: {
          description:
            "isAdmin inválido ou tentativa de alterar o próprio acesso",
        },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Usuário"),
        409: { description: "O usuário já está nesse estado" },
      },
    },
  },
  // ----- Admin: papel de vendedor -----
  "/api/admin/sellers/{userId}/revoke": {
    patch: {
      tags: ["Admin"],
      summary: "Revoga a autorização de vendedor",
      description:
        "Os modelos do vendedor saem do catálogo e as vendas são bloqueadas imediatamente; quem já comprou continua baixando.",
      security: bearer,
      parameters: [pathParam("userId")],
      requestBody: reasonBody,
      responses: {
        200: ok(
          "Autorização revogada",
          data({
            type: "object",
            properties: { id: uuid, sellerAuthorized: { type: "boolean" } },
          }),
        ),
        400: {
          description: "Motivo ausente, não é vendedor ou é o próprio admin",
        },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Usuário"),
      },
    },
  },
  "/api/admin/sellers/{userId}/restore": {
    patch: {
      tags: ["Admin"],
      summary: "Restaura a autorização de um vendedor já aprovado antes",
      security: bearer,
      parameters: [pathParam("userId")],
      responses: {
        200: ok(
          "Autorização restaurada",
          data({
            type: "object",
            properties: { id: uuid, sellerAuthorized: { type: "boolean" } },
          }),
        ),
        400: { description: "Já é vendedor ou nunca foi aprovado" },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Usuário"),
      },
    },
  },

  // ----- Admin: repasses -----
  "/api/admin/payouts/summary": {
    get: {
      tags: ["Admin"],
      summary: "Vendedores com saldo a repassar (liberado ou em carência)",
      description:
        "Inclui quem só tem saldo em carência (availableCents = 0). Só o saldo liberado pode ser registrado em POST /admin/payouts.",
      security: bearer,
      responses: {
        200: ok("Resumo", dataList(ref("PayoutSummaryRow"))),
        401: unauthorized,
        403: forbiddenAdmin,
      },
    },
  },
  "/api/admin/payouts": {
    get: {
      tags: ["Admin"],
      summary: "Histórico de repasses",
      security: bearer,
      parameters: [
        { name: "sellerId", in: "query", schema: uuid },
        ...pageParams,
      ],
      responses: {
        200: ok("Repasses", paginated(ref("Payout"))),
        401: unauthorized,
        403: forbiddenAdmin,
      },
    },
    post: {
      tags: ["Admin"],
      summary: "Registra um repasse (o Pix já foi pago por fora)",
      description:
        "Baixa todo o saldo disponível do vendedor. expectedAmountCents é o valor que o admin transferiu: se o saldo mudou desde que foi consultado, a chamada falha com 409.",
      security: bearer,
      requestBody: jsonBody({
        type: "object",
        required: ["sellerId", "expectedAmountCents"],
        properties: {
          sellerId: uuid,
          expectedAmountCents: { type: "integer", minimum: 1 },
          note: { type: "string", maxLength: 500 },
        },
      }),
      responses: {
        201: ok("Repasse registrado", data(ref("Payout"))),
        400: { description: "Sem saldo disponível ou vendedor sem chave Pix" },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Vendedor"),
        409: conflict("O saldo mudou: confira o resumo de novo"),
      },
    },
  },

  // ----- Admin: impressão 3D -----
  "/api/admin/print-requests": {
    get: {
      tags: ["Admin"],
      summary: "Fila de impressão",
      security: bearer,
      parameters: [
        {
          name: "status",
          in: "query",
          schema: { ...ref("PrintRequestStatus"), default: "requested" },
        },
        ...pageParams,
      ],
      responses: {
        200: ok("Solicitações", paginated(ref("AdminPrintRequest"))),
        401: unauthorized,
        403: forbiddenAdmin,
      },
    },
  },
  "/api/admin/print-requests/{id}": {
    get: {
      tags: ["Admin"],
      summary: "Detalhe de uma solicitação de impressão",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("Solicitação", data(ref("AdminPrintRequest"))),
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Solicitação"),
      },
    },
  },
  "/api/admin/print-requests/{id}/file": {
    get: {
      tags: ["Admin"],
      summary: "URL para baixar o arquivo a imprimir",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok(
          "URL pré-assinada (15 min)",
          data({
            type: "object",
            properties: {
              printRequestId: uuid,
              downloadUrl: { type: "string", format: "uri" },
            },
          }),
        ),
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Solicitação ou arquivo"),
      },
    },
  },
  "/api/admin/print-requests/{id}/quote": {
    patch: {
      tags: ["Admin"],
      summary: "Cota a solicitação (requested ou quoted para quoted)",
      description:
        "Sem priceCents usa a estimativa automática. Recotar invalida a sessão de pagamento aberta.",
      security: bearer,
      parameters: idPath,
      requestBody: jsonBody(
        {
          type: "object",
          properties: {
            priceCents: {
              type: "integer",
              minimum: 50,
              description: "Preço final em centavos, incluindo frete.",
            },
            note: { type: "string", maxLength: 1000 },
          },
        },
        false,
      ),
      responses: {
        200: ok("Solicitação cotada", data(ref("AdminPrintRequest"))),
        400: { description: "Valor inválido ou abaixo de R$ 0,50" },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Solicitação"),
        409: conflict("Status incompatível com a ação"),
      },
    },
  },
  "/api/admin/print-requests/{id}/start-production": {
    patch: {
      tags: ["Admin"],
      summary: "Inicia a produção (paid para in_production)",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("Em produção", data(ref("AdminPrintRequest"))),
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Solicitação"),
        409: conflict("Status incompatível com a ação"),
      },
    },
  },
  "/api/admin/print-requests/{id}/ship": {
    patch: {
      tags: ["Admin"],
      summary: "Registra o envio (in_production para shipped)",
      security: bearer,
      parameters: idPath,
      requestBody: jsonBody({
        type: "object",
        required: ["trackingCode"],
        properties: { trackingCode: { type: "string", maxLength: 100 } },
      }),
      responses: {
        200: ok("Enviada", data(ref("AdminPrintRequest"))),
        400: { description: "Código de rastreio ausente" },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Solicitação"),
        409: conflict("Status incompatível com a ação"),
      },
    },
  },
  "/api/admin/print-requests/{id}/deliver": {
    patch: {
      tags: ["Admin"],
      summary: "Registra a entrega (shipped para delivered)",
      security: bearer,
      parameters: idPath,
      responses: {
        200: ok("Entregue", data(ref("AdminPrintRequest"))),
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Solicitação"),
        409: conflict("Status incompatível com a ação"),
      },
    },
  },
  "/api/admin/print-requests/{id}/cancel": {
    patch: {
      tags: ["Admin"],
      summary:
        "Cancela uma solicitação (estorna o pagamento se já estava paga)",
      description:
        "Se o estorno no Stripe falhar, a solicitação NÃO é cancelada (502).",
      security: bearer,
      parameters: idPath,
      requestBody: reasonBody,
      responses: {
        200: ok("Cancelada", data(ref("AdminPrintRequest"))),
        400: { description: "Motivo ausente" },
        401: unauthorized,
        403: forbiddenAdmin,
        404: notFound("Solicitação"),
        409: conflict("Status incompatível com a ação"),
        502: { description: "Não foi possível estornar o pagamento no Stripe" },
      },
    },
  },
};
