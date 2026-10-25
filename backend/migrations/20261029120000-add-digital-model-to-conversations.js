"use strict";

// Modelo de origem da conversa ("Sobre: Vaso Aurora"). A conversa continua
// única por comprador e criador; o modelo é só o contexto mais recente.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("conversations", "digital_model_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "digital_models", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("conversations", "digital_model_id");
  },
};
