"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("users", "blocked_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.addColumn("users", "blocked_reason", {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    // Bloquear também tira o papel de vendedor (os modelos saem das vendas);
    // este campo lembra disso para o desbloqueio devolver o papel.
    await queryInterface.addColumn("users", "blocked_revoked_seller", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("users", "blocked_revoked_seller");
    await queryInterface.removeColumn("users", "blocked_reason");
    await queryInterface.removeColumn("users", "blocked_at");
  },
};
