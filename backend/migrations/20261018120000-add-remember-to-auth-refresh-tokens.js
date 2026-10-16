"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // true = sessão longa ("manter conectado"). As sessões já existentes
    // continuam longas, então ninguém é deslogado pela migration.
    await queryInterface.addColumn("auth_refresh_tokens", "remember", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("auth_refresh_tokens", "remember");
  },
};
