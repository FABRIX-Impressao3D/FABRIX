"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Com o Stripe Checkout, o método (cartão, boleto...) só é conhecido
    // depois que o cliente escolhe e paga.
    await queryInterface.changeColumn("payments", "method", {
      type: Sequelize.ENUM("pix", "credit_card", "boleto"),
      allowNull: true,
    });

    await queryInterface.addColumn("payments", "stripe_session_id", {
      type: Sequelize.STRING,
      allowNull: true,
      unique: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("payments", "stripe_session_id");

    await queryInterface.sequelize.query(
      "UPDATE payments SET method = 'credit_card' WHERE method IS NULL",
    );
    await queryInterface.changeColumn("payments", "method", {
      type: Sequelize.ENUM("pix", "credit_card", "boleto"),
      allowNull: false,
    });
  },
};