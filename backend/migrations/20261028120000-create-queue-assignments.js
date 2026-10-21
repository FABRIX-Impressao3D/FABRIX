"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("queue_assignments", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      // seller_application | content_report | print_request
      target_type: { type: Sequelize.STRING(40), allowNull: false },
      target_id: { type: Sequelize.UUID, allowNull: false },
      assignee_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      assigned_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      assigned_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    // Um responsável por item: atribuir de novo troca, nunca duplica.
    await queryInterface.addConstraint("queue_assignments", {
      fields: ["target_type", "target_id"],
      type: "unique",
      name: "queue_assignments_target_unique",
    });
    await queryInterface.addIndex("queue_assignments", ["assignee_id"], {
      name: "queue_assignments_assignee_idx",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("queue_assignments");
  },
};
