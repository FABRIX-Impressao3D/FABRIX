"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("admin_audit_logs", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      // O registro sobrevive à exclusão da conta do administrador.
      actor_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      // Texto, não ENUM: uma ação nova não exige migration.
      action: { type: Sequelize.STRING(60), allowNull: false },
      target_type: { type: Sequelize.STRING(40), allowNull: false },
      target_id: { type: Sequelize.UUID, allowNull: true },
      summary: { type: Sequelize.STRING(255), allowNull: false },
      // Só dados não sensíveis: motivo, status antes/depois, valores, ids.
      metadata: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: {},
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.sequelize.query(
      `CREATE INDEX admin_audit_logs_created_at_idx
         ON admin_audit_logs (created_at DESC)`,
    );
    await queryInterface.sequelize.query(
      `CREATE INDEX admin_audit_logs_target_idx
         ON admin_audit_logs (target_type, target_id, created_at DESC)`,
    );
    await queryInterface.sequelize.query(
      `CREATE INDEX admin_audit_logs_actor_idx
         ON admin_audit_logs (actor_id, created_at DESC)`,
    );
    await queryInterface.sequelize.query(
      `CREATE INDEX admin_audit_logs_action_idx
         ON admin_audit_logs (action, created_at DESC)`,
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("admin_audit_logs");
  },
};
