"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("support_requests", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      // Nulo para visitantes; apagar a conta não apaga o chamado.
      user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      name: {
        type: Sequelize.STRING(120),
        allowNull: false,
      },
      email: {
        type: Sequelize.STRING(254),
        allowNull: false,
      },
      subject: {
        type: Sequelize.ENUM(
          "compras",
          "impressao",
          "conta",
          "vender",
          "outro",
        ),
        allowNull: false,
      },
      order_reference: {
        type: Sequelize.STRING(40),
        allowNull: true,
      },
      message: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM("open", "answered", "closed"),
        allowNull: false,
        defaultValue: "open",
      },
      // Quando a pessoa autorizou o uso dos dados para a resposta.
      consented_at: {
        type: Sequelize.DATE,
        allowNull: false,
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

    // Fila do suporte: abertos primeiro, por data.
    await queryInterface.addIndex(
      "support_requests",
      ["status", "created_at"],
      {
        name: "support_requests_status_created_at_index",
      },
    );
    await queryInterface.addIndex("support_requests", ["user_id"], {
      name: "support_requests_user_id_index",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("support_requests");
    await queryInterface.sequelize.query(
      "DROP TYPE IF EXISTS enum_support_requests_subject",
    );
    await queryInterface.sequelize.query(
      "DROP TYPE IF EXISTS enum_support_requests_status",
    );
  },
};
