"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Preço final definido pela operação (inclui frete) e observações do operador.
    await queryInterface.addColumn("print_requests", "quoted_price_cents", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn("print_requests", "operator_note", {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    // Pagamento pelo Stripe Checkout (um por solicitação).
    await queryInterface.addColumn("print_requests", "stripe_session_id", {
      type: Sequelize.STRING,
      allowNull: true,
      unique: true,
    });
    await queryInterface.addColumn(
      "print_requests",
      "stripe_payment_intent_id",
      {
        type: Sequelize.STRING,
        allowNull: true,
      },
    );
    await queryInterface.addColumn("print_requests", "paid_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn("print_requests", "refunded_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.sequelize.query(
      "ALTER TABLE print_requests ADD CONSTRAINT print_requests_quoted_price_non_negative CHECK (quoted_price_cents IS NULL OR quoted_price_cents >= 0)",
    );

    // Solicitações que já estavam "quoted" ou além sem preço definido passam
    // a usar a estimativa como preço final.
    await queryInterface.sequelize.query(`
      UPDATE print_requests
      SET quoted_price_cents = estimated_price_cents
      WHERE status IN ('quoted', 'paid', 'in_production', 'shipped', 'delivered')
        AND quoted_price_cents IS NULL
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      "ALTER TABLE print_requests DROP CONSTRAINT IF EXISTS print_requests_quoted_price_non_negative",
    );
    await queryInterface.removeColumn("print_requests", "refunded_at");
    await queryInterface.removeColumn("print_requests", "paid_at");
    await queryInterface.removeColumn(
      "print_requests",
      "stripe_payment_intent_id",
    );
    await queryInterface.removeColumn("print_requests", "stripe_session_id");
    await queryInterface.removeColumn("print_requests", "operator_note");
    await queryInterface.removeColumn("print_requests", "quoted_price_cents");
  },
};
