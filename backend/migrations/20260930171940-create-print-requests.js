"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("print_requests", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      digital_model_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "digital_models",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      custom_file_key: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      material: {
        type: Sequelize.ENUM("pla", "abs", "petg", "resin", "tpu"),
        allowNull: false,
        defaultValue: "pla",
      },
      color: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "Preto",
      },
      infill_percentage: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 20,
      },
      layer_height_mm: {
        type: Sequelize.DECIMAL(3, 2),
        allowNull: false,
        defaultValue: 0.2,
      },
      quantity: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      shipping_address: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      tracking_code: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      estimated_price_cents: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM(
          "requested",
          "quoted",
          "paid",
          "in_production",
          "shipped",
          "delivered",
          "canceled",
        ),
        allowNull: false,
        defaultValue: "requested",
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

    await queryInterface.addIndex("print_requests", ["user_id"]);
    await queryInterface.addIndex("print_requests", ["digital_model_id"]);
    await queryInterface.addIndex("print_requests", ["status"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("print_requests");

    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_print_requests_material";',
    );
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_print_requests_status";',
    );
  },
};
