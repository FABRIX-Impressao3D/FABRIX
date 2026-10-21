"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("coupons", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      // Sempre em maiúsculas: a busca por código não diferencia caixa.
      code: { type: Sequelize.STRING(32), allowNull: false, unique: true },
      type: { type: Sequelize.ENUM("percent", "fixed"), allowNull: false },
      // percent: 1 a 100. fixed: centavos.
      value: { type: Sequelize.INTEGER, allowNull: false },
      min_order_cents: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      max_redemptions: { type: Sequelize.INTEGER, allowNull: true },
      max_per_user: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      starts_at: { type: Sequelize.DATE, allowNull: true },
      expires_at: { type: Sequelize.DATE, allowNull: true },
      active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    // Uma linha por pedido que usou cupom. Só conta como uso enquanto o
    // pedido não está cancelado (pending_payment ou paid): cancelar ou
    // expirar o pedido devolve o cupom sem nenhum código extra.
    await queryInterface.createTable("coupon_redemptions", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      coupon_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "coupons", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      order_id: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: true,
        references: { model: "orders", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      discount_cents: { type: Sequelize.INTEGER, allowNull: false },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });
    await queryInterface.addIndex("coupon_redemptions", ["coupon_id"]);
    await queryInterface.addIndex("coupon_redemptions", ["user_id", "coupon_id"]);

    // subtotal_cents: nas linhas antigas é o próprio total (não havia desconto).
    await queryInterface.addColumn("orders", "subtotal_cents", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.sequelize.query(
      "UPDATE orders SET subtotal_cents = total_price_cents",
    );
    await queryInterface.changeColumn("orders", "subtotal_cents", {
      type: Sequelize.INTEGER,
      allowNull: false,
    });
    await queryInterface.addColumn("orders", "discount_cents", {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
    await queryInterface.addColumn("orders", "coupon_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "coupons", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("orders", "coupon_id");
    await queryInterface.removeColumn("orders", "discount_cents");
    await queryInterface.removeColumn("orders", "subtotal_cents");
    await queryInterface.dropTable("coupon_redemptions");
    await queryInterface.dropTable("coupons");
    await queryInterface.sequelize.query(
      "DROP TYPE IF EXISTS enum_coupons_type",
    );
  },
};
