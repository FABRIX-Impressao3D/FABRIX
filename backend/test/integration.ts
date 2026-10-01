import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import path from "node:path";

const projectName = "fabrix-integration-test";
const composeFile = path.resolve(__dirname, "../../compose.test.yml");
const composeArgs = ["compose", "-f", composeFile, "-p", projectName];
const backendDirectory = path.resolve(__dirname, "..");
const sequelizeCli = path.resolve(
  backendDirectory,
  "node_modules/sequelize-cli/lib/sequelize",
);
const databaseEnvironment = {
  ...process.env,
  NODE_ENV: "development",
  DB_HOST: "127.0.0.1",
  DB_PORT: "55432",
  POSTGRES_DB: "fabrix_integration",
  POSTGRES_USER: "fabrix_test",
  POSTGRES_PASSWORD: "fabrix_test",
};

const run = (command: string, args: string[], env = process.env) => {
  const executable =
    process.platform === "win32" && command === "npx" ? "npx.cmd" : command;
  const result = spawnSync(executable, args, {
    cwd: backendDirectory,
    env,
    stdio: "inherit",
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} terminou com código ${result.status}`);
  }
};

let composeStarted = true;

const main = async () => {
  try {
    run("docker", [...composeArgs, "up", "-d", "--wait"]);
    run(process.execPath, [sequelizeCli, "db:migrate"], databaseEnvironment);

    Object.assign(process.env, databaseEnvironment);
    const { sequelize } = await import("../src/config/database");
    const { User } = await import("../src/models/User");
    const { DigitalModel } = await import("../src/models/DigitalModel");
    const { Cart } = await import("../src/models/Cart");
    const { CartItem } = await import("../src/models/CartItem");
    const { Order } = await import("../src/models/Order");
    const { OrderItem } = await import("../src/models/OrdemItem");
    const { Payment } = await import("../src/models/Payment");
    const { CartService } = await import("../src/services/cartService");
    const { OrderService } = await import("../src/services/orderService");
    const { PaymentService } = await import("../src/services/paymentService");
    const { PurchaseService } = await import("../src/services/purchaseService");
    const {
      storageProvider,
    } = await import(
      "../src/providers/StorageProvider/implementations/S3StorageProvider"
    );
    await import("../src/models/cartAssociations");
    await import("../src/models/categoryAssociations");
    await import("../src/models/orderAssociations");
    await import("../src/models/paymentAssociations");

    const email = `integration-${randomUUID()}@example.com`;
    const user = await User.create({
      name: "Integration Buyer",
      email,
      passwordHash: "test-hash",
    });
    const persistedUser = await User.findByPk(user.id);

    assert.equal(persistedUser?.email, email);
    assert.equal(persistedUser?.name, "Integration Buyer");

    await assert.rejects(
      User.create({
        name: "Duplicate Email",
        email,
        passwordHash: "test-hash",
      }),
    );

    const seller = await User.create({
      name: "Integration Seller",
      email: `seller-${randomUUID()}@example.com`,
      passwordHash: "test-hash",
    });
    const digitalModel = await DigitalModel.create({
      sellerId: seller.id,
      title: "Integration Model",
      description: "Model used by the integration harness.",
      priceCents: 1500,
      fileKey: "models/integration.stl",
    });
    const cart = await Cart.create({ userId: user.id });
    const cartItem = await CartItem.create({
      cartId: cart.id,
      digitalModelId: digitalModel.id,
    });

    const persistedCart = await Cart.findByPk(cart.id, {
      include: [{ association: "user" }, { association: "items" }],
    });
    const persistedItem = await CartItem.findByPk(cartItem.id, {
      include: [{ association: "cart" }, { association: "digitalModel" }],
    });

    assert.equal(persistedCart?.userId, user.id);
    assert.equal(persistedCart?.get("items")?.[0]?.id, cartItem.id);
    assert.equal(persistedItem?.cartId, cart.id);
    assert.equal(persistedItem?.digitalModelId, digitalModel.id);
    assert.equal(persistedItem?.get("cart")?.id, cart.id);
    assert.equal(persistedItem?.get("digitalModel")?.id, digitalModel.id);

    await assert.rejects(
      CartItem.create({
        cartId: cart.id,
        digitalModelId: randomUUID(),
      }),
    );

    const serviceModel = await DigitalModel.create({
      sellerId: seller.id,
      title: "Service Integration Model",
      description: "Model used to exercise CartService.",
      priceCents: 2500,
      fileKey: "models/service-integration.stl",
      status: "published",
    });
    await seller.update({ sellerAuthorized: true });

    const cartService = new CartService();
    const cartAfterAdd = await cartService.addItem(user.id, serviceModel.id);

    assert.equal(cartAfterAdd.itemCount, 2);
    assert.equal(
      cartAfterAdd.items.some((item) => item.digitalModel.id === serviceModel.id),
      true,
    );
    assert.equal(cartAfterAdd.totalPriceCents, 4000);

    await assert.rejects(
      cartService.addItem(user.id, serviceModel.id),
      /já está no seu carrinho/,
    );

    await digitalModel.update({ status: "published" });
    const orderService = new OrderService();
    const order = await orderService.createFromCart(user.id);
    const persistedOrder = await Order.findByPk(order.id, {
      include: [{ association: "items" }],
    });

    assert.equal(persistedOrder?.buyerId, user.id);
    assert.equal(persistedOrder?.totalPriceCents, 4000);
    assert.equal(persistedOrder?.get("items")?.length, 2);
    assert.equal(await CartItem.count({ where: { cartId: cart.id } }), 0);

    const paymentService = new PaymentService();
    const payment = await paymentService.processPayment(user.id, {
      orderId: order.id,
      method: "pix",
    });
    const repeatedPayment = await paymentService.processPayment(user.id, {
      orderId: order.id,
      method: "credit_card",
    });

    assert.equal(payment.status, "paid");
    assert.equal(repeatedPayment.id, payment.id);
    assert.equal(repeatedPayment.transactionId, payment.transactionId);
    assert.equal(await Payment.count({ where: { orderId: order.id } }), 1);
    assert.equal((await Order.findByPk(order.id))?.status, "paid");

    const originalDownloadUrl = storageProvider.getDownloadUrl;
    storageProvider.getDownloadUrl = async (fileKey: string) =>
      `https://storage.test/${fileKey}`;
    const purchaseService = new PurchaseService();

    await assert.rejects(
      purchaseService.getDownloadAuthorization(
        randomUUID(),
        serviceModel.id,
      ),
      /não possui autorização/,
    );

    const sellerDownload = await purchaseService.getDownloadAuthorization(
      seller.id,
      serviceModel.id,
    );
    assert.equal(sellerDownload.accessType, "seller");

    const buyerDownload = await purchaseService.getDownloadAuthorization(
      user.id,
      serviceModel.id,
    );
    assert.equal(buyerDownload.accessType, "buyer");
    assert.equal(buyerDownload.downloadUrl, "https://storage.test/models/service-integration.stl");
    storageProvider.getDownloadUrl = originalDownloadUrl;

    const rollbackBuyer = await User.create({
      name: "Rollback Buyer",
      email: `rollback-${randomUUID()}@example.com`,
      passwordHash: "test-hash",
    });
    const rollbackCart = await Cart.create({ userId: rollbackBuyer.id });
    const rollbackModel = await DigitalModel.create({
      sellerId: seller.id,
      title: "Rollback Model",
      description: "Draft model used to verify transaction rollback.",
      priceCents: 3000,
      fileKey: "models/rollback.stl",
      status: "draft",
    });
    const rollbackItem = await CartItem.create({
      cartId: rollbackCart.id,
      digitalModelId: rollbackModel.id,
    });
    const ordersBeforeRollback = await Order.count();

    await assert.rejects(
      orderService.createFromCart(rollbackBuyer.id),
      /não está mais disponível para compra/,
    );

    assert.equal(await Order.count(), ordersBeforeRollback);
    assert.equal(
      await CartItem.count({ where: { id: rollbackItem.id } }),
      1,
    );

    await rollbackItem.destroy();
    await rollbackModel.destroy();
    await rollbackCart.destroy();
    await rollbackBuyer.destroy();
    await OrderItem.destroy({ where: { orderId: order.id } });
    await Payment.destroy({ where: { orderId: order.id } });
    await order.destroy();
    await cartItem.destroy();
    await CartItem.destroy({ where: { digitalModelId: serviceModel.id } });
    await cart.destroy();
    await digitalModel.destroy();
    await serviceModel.destroy();
    await seller.destroy();
    await user.destroy();
    await sequelize.close();
    console.log(
      "PostgreSQL integration test passed: persistence and unique email constraint.",
    );
  } finally {
    if (composeStarted) {
      run("docker", [...composeArgs, "down", "-v", "--remove-orphans"]);
    }
  }
};

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
