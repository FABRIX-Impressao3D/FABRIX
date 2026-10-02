"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("model_comments", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      digital_model_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "digital_models",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      author_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      body: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM("active", "hidden", "deleted"),
        allowNull: false,
        defaultValue: "active",
      },
      moderated_by_user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      moderation_reason: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      hidden_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true,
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

    await queryInterface.addIndex("model_comments", [
      "digital_model_id",
      "status",
      "created_at",
    ]);

    await queryInterface.addIndex("model_comments", ["author_id"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("model_comments");

    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_model_comments_status";',
    );
  },
};
