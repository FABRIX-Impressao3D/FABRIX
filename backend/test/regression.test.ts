import assert from "node:assert/strict";
import { test } from "node:test";
import { PaymentController } from "../src/controllers/paymentController";
import { AuthMiddleware } from "../src/middlewares/authMiddleware";
import { isDigitalModelAvailableForPrint } from "../src/services/printRequestService";
import { UserController } from "../src/controllers/userController";
import { SellerApplicationController } from "../src/controllers/sellerApplicationController";
import { DigitalModelController } from "../src/controllers/digitalModelController";
import { OrderController } from "../src/controllers/orderController";
import { PrintRequestController } from "../src/controllers/printRequestController";
import { CartController } from "../src/controllers/cartController";
import { PurchaseController } from "../src/controllers/purchaseController";

const createResponse = () => {
  let statusCode = 200;
  let body: unknown;

  return {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(value: unknown) {
      body = value;
      return this;
    },
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
  };
};

test("payment controller rejects unsupported methods before calling the service", async () => {
  const controller = new PaymentController();
  let serviceCalled = false;

  (controller as any).paymentService = {
    processPayment: async () => {
      serviceCalled = true;
    },
  };

  await assert.rejects(
    controller.processPayment(
      {
        body: {
          orderId: "11111111-1111-4111-8111-111111111111",
          method: "cash",
        },
        userId: "buyer-id",
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 &&
      error.message ===
        "O método de pagamento deve ser pix, credit_card ou boleto.",
  );

  assert.equal(serviceCalled, false);
});

test("payment controller rejects a missing order identifier through shared validation", async () => {
  const controller = new PaymentController();

  await assert.rejects(
    controller.processPayment(
      {
        body: { orderId: " ", method: "pix" },
        userId: "buyer-id",
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 &&
      error.message === "O identificador do pedido é obrigatório.",
  );
});

test("payment controller normalizes valid methods before calling the service", async () => {
  const controller = new PaymentController();
  let receivedMethod: string | undefined;

  (controller as any).paymentService = {
    processPayment: async (
      _buyerId: string,
      data: { method: string },
    ) => {
      receivedMethod = data.method;
      return {
        id: "payment-id",
        orderId: "order-id",
        amountCents: 100,
        method: data.method,
        status: "paid",
        transactionId: "tx-id",
        paidAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    },
  };

  const response = createResponse();
  await controller.processPayment(
    {
      body: {
        orderId: " 11111111-1111-4111-8111-111111111111 ",
        method: " PIX ",
      },
      userId: "buyer-id",
    } as any,
    response as any,
  );

  assert.equal(receivedMethod, "pix");
  assert.equal(response.statusCode, 200);
});

test("authentication middleware rejects requests without a Bearer token", () => {
  const middleware = new AuthMiddleware();
  let receivedError: { statusCode?: number; message?: string } | undefined;

  middleware.authenticate(
    { headers: {} } as any,
    {} as any,
    (error?: unknown) => {
      receivedError = error as typeof receivedError;
    },
  );

  assert.equal(receivedError?.statusCode, 401);
  assert.equal(receivedError?.message, "Token de autenticação não informado");
});

test("print requests allow published models from authorized sellers", () => {
  assert.equal(isDigitalModelAvailableForPrint("published", true), true);
});

test("print requests reject unavailable model states or sellers", () => {
  assert.equal(isDigitalModelAvailableForPrint("draft", true), false);
  assert.equal(isDigitalModelAvailableForPrint("archived", true), false);
  assert.equal(isDigitalModelAvailableForPrint("published", false), false);
});

test("user registration rejects an invalid email", async () => {
  const controller = new UserController();

  await assert.rejects(
    controller.create(
      { body: { name: "Ada", email: "invalid", password: "password" } } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 && error.message === "Informe um e-mail válido.",
  );
});

test("user registration rejects an overlong name", async () => {
  const controller = new UserController();

  await assert.rejects(
    controller.create(
      {
        body: {
          name: "A".repeat(101),
          email: "ada@example.com",
          password: "password",
        },
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 &&
      error.message === "O nome pode ter no máximo 100 caracteres.",
  );
});

test("user registration normalizes valid name and email", async () => {
  const controller = new UserController();
  let receivedData: { name: string; email: string; password: string } | undefined;

  (controller as any).userService = {
    create: async (data: typeof receivedData) => {
      receivedData = data;
      return {
        id: "user-id",
        name: data?.name,
        email: data?.email,
        sellerAuthorized: false,
        isAdmin: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    },
  };

  const response = createResponse();
  await controller.create(
    {
      body: {
        name: " Ada Lovelace ",
        email: " ADA@EXAMPLE.COM ",
        password: "password",
      },
    } as any,
    response as any,
  );

  assert.deepEqual(receivedData, {
    name: "Ada Lovelace",
    email: "ada@example.com",
    password: "password",
  });
  assert.equal(response.statusCode, 201);
});

test("seller application rejects an overlong store name", async () => {
  const controller = new SellerApplicationController();

  await assert.rejects(
    controller.create(
      {
        userId: "user-id",
        body: {
          storeName: "A".repeat(101),
          bio: "Bio",
        },
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 &&
      error.message ===
        "O nome da loja ou marca pode ter no máximo 100 caracteres.",
  );
});

test("seller application rejects an invalid portfolio URL", async () => {
  const controller = new SellerApplicationController();

  await assert.rejects(
    controller.create(
      {
        userId: "user-id",
        body: {
          storeName: "Fabrix",
          bio: "Bio",
          portfolioUrl: "javascript:alert(1)",
        },
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 &&
      error.message === "A URL do portfólio deve ser HTTP ou HTTPS.",
  );
});

test("seller application normalizes a valid payload", async () => {
  const controller = new SellerApplicationController();
  let receivedData: Record<string, unknown> | undefined;

  (controller as any).sellerApplicationService = {
    create: async (_userId: string, data: Record<string, unknown>) => {
      receivedData = data;
      return {
        id: "application-id",
        userId: "user-id",
        ...data,
        get: () => undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    },
  };

  const response = createResponse();
  await controller.create(
    {
      userId: "user-id",
      body: {
        storeName: " Fabrix 3D ",
        bio: " Modelos para impressão ",
        portfolioUrl: " https://example.com/portfolio ",
      },
    } as any,
    response as any,
  );

  assert.deepEqual(receivedData, {
    storeName: "Fabrix 3D",
    bio: "Modelos para impressão",
    portfolioUrl: "https://example.com/portfolio",
  });
  assert.equal(response.statusCode, 201);
});

test("digital model creation rejects a negative price", async () => {
  const controller = new DigitalModelController();

  await assert.rejects(
    controller.create(
      {
        userId: "seller-id",
        body: {
          title: "Model",
          description: "Description",
          priceCents: -1,
          fileKey: "models/model.stl",
        },
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 &&
      error.message ===
        "O preço deve ser um número inteiro maior ou igual a zero.",
  );
});

test("digital model creation rejects a non-http thumbnail URL", async () => {
  const controller = new DigitalModelController();

  await assert.rejects(
    controller.create(
      {
        userId: "seller-id",
        body: {
          title: "Model",
          description: "Description",
          priceCents: 1000,
          fileKey: "models/model.stl",
          thumbnailUrl: "javascript:alert(1)",
        },
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 &&
      error.message ===
        "A thumbnail deve ser uma URL HTTP ou HTTPS válida.",
  );
});

test("digital model creation normalizes valid fields and categories", async () => {
  const controller = new DigitalModelController();
  let receivedData: Record<string, unknown> | undefined;

  (controller as any).digitalModelService = {
    create: async (data: Record<string, unknown>) => {
      receivedData = data;
      return {
        id: "model-id",
        sellerId: "seller-id",
        title: data.title,
        description: data.description,
        priceCents: data.priceCents,
        fileKey: data.fileKey,
        thumbnailUrl: data.thumbnailUrl,
        status: "draft",
        createdAt: new Date(),
        updatedAt: new Date(),
        get: () => undefined,
      };
    },
  };

  const response = createResponse();
  await controller.create(
    {
      userId: "seller-id",
      body: {
        title: " Model ",
        description: " Description ",
        priceCents: 1000,
        fileKey: " models/model.stl ",
        thumbnailUrl: " https://example.com/model.png ",
        categoryIds: [
          " 11111111-1111-4111-8111-111111111111 ",
          "22222222-2222-4222-8222-222222222222",
        ],
      },
    } as any,
    response as any,
  );

  assert.deepEqual(receivedData, {
    sellerId: "seller-id",
    title: "Model",
    description: "Description",
    priceCents: 1000,
    fileKey: "models/model.stl",
    thumbnailUrl: "https://example.com/model.png",
    categoryIds: [
      "11111111-1111-4111-8111-111111111111",
      "22222222-2222-4222-8222-222222222222",
    ],
  });
  assert.equal(response.statusCode, 201);
});

test("digital model update rejects a file key outside the models prefix", async () => {
  const controller = new DigitalModelController();
  let serviceCalled = false;

  (controller as any).digitalModelService = {
    update: async () => {
      serviceCalled = true;
    },
  };

  await assert.rejects(
    controller.update(
      {
        userId: "seller-id",
        params: { id: "33333333-3333-4333-8333-333333333333" },
        body: { fileKey: "uploads/model.stl" },
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 &&
      error.message === "A chave do arquivo do modelo é inválida.",
  );

  assert.equal(serviceCalled, false);
});

test("digital model update rejects empty category identifiers", async () => {
  const controller = new DigitalModelController();
  let serviceCalled = false;

  (controller as any).digitalModelService = {
    update: async () => {
      serviceCalled = true;
    },
  };

  await assert.rejects(
    controller.update(
      {
        userId: "seller-id",
        params: { id: "33333333-3333-4333-8333-333333333333" },
        body: { categoryIds: ["33333333-3333-4333-8333-333333333333", " "] },
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 &&
      error.message ===
        "categoryIds deve conter identificadores UUID válidos.",
  );

  assert.equal(serviceCalled, false);
});

test("digital model update normalizes valid fields before calling the service", async () => {
  const controller = new DigitalModelController();
  let receivedId: string | undefined;
  let receivedSellerId: string | undefined;
  let receivedData: Record<string, unknown> | undefined;

  (controller as any).digitalModelService = {
    update: async (
      id: string,
      sellerId: string,
      data: Record<string, unknown>,
    ) => {
      receivedId = id;
      receivedSellerId = sellerId;
      receivedData = data;
      return {
        id,
        sellerId,
        title: data.title,
        description: data.description,
        priceCents: data.priceCents,
        fileKey: data.fileKey,
        thumbnailUrl: data.thumbnailUrl,
        status: "draft",
        createdAt: new Date(),
        updatedAt: new Date(),
        get: () => undefined,
      };
    },
  };

  const response = createResponse();
  await controller.update(
    {
      userId: "seller-id",
      params: { id: "44444444-4444-4444-8444-444444444444" },
      body: {
        title: " Updated model ",
        description: " Updated description ",
        priceCents: 2500,
        fileKey: " models/updated.stl ",
        thumbnailUrl: " https://example.com/updated.png ",
        categoryIds: [
          " 55555555-5555-4555-8555-555555555555 ",
          "66666666-6666-4666-8666-666666666666 ",
        ],
      },
    } as any,
    response as any,
  );

  assert.equal(receivedId, "44444444-4444-4444-8444-444444444444");
  assert.equal(receivedSellerId, "seller-id");
  assert.deepEqual(receivedData, {
    title: "Updated model",
    description: "Updated description",
    priceCents: 2500,
    fileKey: "models/updated.stl",
    thumbnailUrl: "https://example.com/updated.png",
    categoryIds: [
      "55555555-5555-4555-8555-555555555555",
      "66666666-6666-4666-8666-666666666666",
    ],
  });
  assert.equal(response.statusCode, 200);
});

test("digital model update rejects an invalid route UUID before calling the service", async () => {
  const controller = new DigitalModelController();
  let serviceCalled = false;

  (controller as any).digitalModelService = {
    update: async () => {
      serviceCalled = true;
    },
  };

  await assert.rejects(
    controller.update(
      {
        userId: "seller-id",
        params: { id: "model-id" },
        body: { priceCents: 1000 },
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 && error.message === "Identificador inválido.",
  );

  assert.equal(serviceCalled, false);
});

test("order controller rejects an invalid route UUID before calling the service", async () => {
  const controller = new OrderController();
  let serviceCalled = false;

  (controller as any).orderService = {
    getByIdAndBuyer: async () => {
      serviceCalled = true;
    },
  };

  await assert.rejects(
    controller.getById(
      {
        userId: "buyer-id",
        params: { id: "order-id" },
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 && error.message === "Identificador inválido",
  );

  assert.equal(serviceCalled, false);
});

test("print request controller rejects an invalid model UUID before calling the service", async () => {
  const controller = new PrintRequestController();
  let serviceCalled = false;

  (controller as any).printRequestService = {
    create: async () => {
      serviceCalled = true;
    },
  };

  await assert.rejects(
    controller.create(
      {
        userId: "user-id",
        body: {
          digitalModelId: "model-id",
          material: "pla",
          shippingAddress: "Address",
        },
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 &&
      error.message === "O identificador do modelo digital é inválido.",
  );

  assert.equal(serviceCalled, false);
});

test("cart controller rejects an invalid model UUID before adding an item", async () => {
  const controller = new CartController();
  let serviceCalled = false;

  (controller as any).cartService = {
    addItem: async () => {
      serviceCalled = true;
    },
  };

  await assert.rejects(
    controller.addItem(
      {
        userId: "user-id",
        body: { digitalModelId: "model-id" },
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 &&
      error.message === "O identificador do modelo digital é obrigatório.",
  );

  assert.equal(serviceCalled, false);
});

test("cart controller rejects an invalid item UUID before removing it", async () => {
  const controller = new CartController();
  let serviceCalled = false;

  (controller as any).cartService = {
    removeItem: async () => {
      serviceCalled = true;
    },
  };

  await assert.rejects(
    controller.removeItem(
      {
        userId: "user-id",
        params: { id: "item-id" },
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 && error.message === "ID do item inválido.",
  );

  assert.equal(serviceCalled, false);
});

test("purchase controller rejects an invalid model UUID before authorizing download", async () => {
  const controller = new PurchaseController();
  let serviceCalled = false;

  (controller as any).purchaseService = {
    getDownloadAuthorization: async () => {
      serviceCalled = true;
    },
  };

  await assert.rejects(
    controller.getDownloadAuthorization(
      {
        userId: "user-id",
        params: { id: "model-id" },
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 &&
      error.message === "Identificador do modelo inválido.",
  );

  assert.equal(serviceCalled, false);
});

test("seller application admin rejects an invalid UUID before approval", async () => {
  const controller = new SellerApplicationController();
  let serviceCalled = false;

  (controller as any).sellerApplicationService = {
    approve: async () => {
      serviceCalled = true;
    },
  };

  await assert.rejects(
    controller.approve(
      {
        params: { id: "application-id" },
      } as any,
      createResponse() as any,
    ),
    (error: { statusCode?: number; message?: string }) =>
      error.statusCode === 400 && error.message === "Identificador inválido.",
  );

  assert.equal(serviceCalled, false);
});
