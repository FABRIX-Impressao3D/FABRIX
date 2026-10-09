"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const run = (sql) => queryInterface.sequelize.query(sql);

    // Modelos já publicados continuam publicados.
    await run(
      `ALTER TYPE "enum_digital_models_status" ADD VALUE IF NOT EXISTS 'pending_review'`,
    );
    await run(
      `ALTER TYPE "enum_digital_models_status" ADD VALUE IF NOT EXISTS 'rejected'`,
    );
    await run(
      `ALTER TYPE "enum_digital_models_status" ADD VALUE IF NOT EXISTS 'suspended'`,
    );

    await queryInterface.addColumn("digital_models", "review_note", {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    await queryInterface.addColumn("digital_models", "reviewed_by", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    await queryInterface.addColumn("digital_models", "reviewed_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });

    // Fila de moderação (mais antigos primeiro) e catálogo.
    await queryInterface.addIndex("digital_models", ["status", "created_at"], {
      name: "digital_models_status_created_at_idx",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      "digital_models",
      "digital_models_status_created_at_idx",
    );
    await queryInterface.removeColumn("digital_models", "reviewed_at");
    await queryInterface.removeColumn("digital_models", "reviewed_by");
    await queryInterface.removeColumn("digital_models", "review_note");
    // O Postgres não permite remover valores de um ENUM: os 3 novos ficam no tipo.
  },
};
