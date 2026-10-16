"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("users", "newsletter", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });

    // Quando o usuário aceitou receber novidades (registro de consentimento).
    await queryInterface.addColumn("users", "newsletter_consent_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("users", "newsletter_consent_at");
    await queryInterface.removeColumn("users", "newsletter");
  },
};
