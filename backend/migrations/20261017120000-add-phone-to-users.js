"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Só dígitos (DDD + número). Nullable: usuários antigos não têm telefone.
    await queryInterface.addColumn("users", "phone", {
      type: Sequelize.STRING(11),
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("users", "phone");
  },
};
