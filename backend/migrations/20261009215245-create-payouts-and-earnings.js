"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const timestamps = {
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
    };

    await queryInterface.createTable("seller_payout_profiles", {
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      pix_key_type: {
        type: Sequelize.ENUM("cpf", "cnpj", "email", "phone", "random"),
        allowNull: false,
      },
      pix_key: {
        type: Sequelize.STRING(140),
        allowNull: false,
      },
      ...timestamps,
    });

    await queryInterface.createTable("payouts", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      seller_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      amount_cents: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      item_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      // Cópia da chave no momento do pagamento: o histórico não muda se o
      // vendedor trocar a chave depois.
      pix_key_type: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      pix_key: {
        type: Sequelize.STRING(140),
        allowNull: false,
      },
      note: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      paid_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      paid_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      ...timestamps,
    });

    await queryInterface.addIndex("payouts", ["seller_id", "paid_at"]);
    await queryInterface.sequelize.query(
      "ALTER TABLE payouts ADD CONSTRAINT payouts_amount_positive CHECK (amount_cents > 0)",
    );

    await queryInterface.addColumn("order_items", "commission_bps", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn("order_items", "platform_fee_cents", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn("order_items", "seller_earning_cents", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn("order_items", "settled_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn("order_items", "available_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn("order_items", "payout_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "payouts", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    });

    await queryInterface.addIndex("order_items", ["seller_id", "payout_id"]);
    await queryInterface.addIndex("order_items", ["available_at"]);

    // Vendas pagas antes desta migration: usa 10% e 7 dias de carência.
    // Em produção, ajuste estes valores antes de rodar.
    await queryInterface.sequelize.query(`
      UPDATE order_items oi
      SET commission_bps = 1000,
          platform_fee_cents = ROUND(oi.price_cents * 1000 / 10000.0),
          seller_earning_cents = oi.price_cents - ROUND(oi.price_cents * 1000 / 10000.0),
          settled_at = o.updated_at,
          available_at = o.updated_at + INTERVAL '7 days'
      FROM orders o
      WHERE o.id = oi.order_id AND o.status = 'paid'
    `);
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("order_items", "payout_id");
    await queryInterface.removeColumn("order_items", "available_at");
    await queryInterface.removeColumn("order_items", "settled_at");
    await queryInterface.removeColumn("order_items", "seller_earning_cents");
    await queryInterface.removeColumn("order_items", "platform_fee_cents");
    await queryInterface.removeColumn("order_items", "commission_bps");

    await queryInterface.dropTable("payouts");
    await queryInterface.dropTable("seller_payout_profiles");
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_seller_payout_profiles_pix_key_type";',
    );
  },
};