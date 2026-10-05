"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("content_reports", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      reporter_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      target_type: {
        type: Sequelize.ENUM("comment", "message"),
        allowNull: false,
      },
      target_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      reason: {
        type: Sequelize.ENUM(
          "spam",
          "abusive",
          "hate",
          "sexual",
          "intellectual_property",
          "other",
        ),
        allowNull: false,
      },
      details: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM("pending", "reviewed", "dismissed"),
        allowNull: false,
        defaultValue: "pending",
      },
      reviewed_by_user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      reviewed_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      resolution_note: {
        type: Sequelize.TEXT,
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

    await queryInterface.addIndex(
      "content_reports",
      ["target_type", "target_id", "status"],
      { name: "content_reports_target_status_index" },
    );

    await queryInterface.addIndex("content_reports", ["reporter_id"], {
      name: "content_reports_reporter_index",
    });

    await queryInterface.addConstraint("content_reports", {
      fields: ["reporter_id", "target_type", "target_id"],
      type: "unique",
      name: "content_reports_one_report_per_user_and_target",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("content_reports");
  },
};
