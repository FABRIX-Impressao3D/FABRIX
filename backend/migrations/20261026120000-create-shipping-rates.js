"use strict";

// Frete por região do Brasil (valor fixo + prazo em dias úteis). Os valores
// iniciais são um ponto de partida: o administrador ajusta pela API.
const RATES = [
  ["SE", 1800, 5],
  ["S", 2200, 6],
  ["CO", 2600, 7],
  ["NE", 3000, 8],
  ["N", 3600, 10],
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("shipping_rates", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      region: {
        type: Sequelize.ENUM("N", "NE", "CO", "SE", "S"),
        allowNull: false,
        unique: true,
      },
      price_cents: { type: Sequelize.INTEGER, allowNull: false },
      delivery_days: { type: Sequelize.INTEGER, allowNull: false },
      active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    for (const [region, price, days] of RATES) {
      await queryInterface.sequelize.query(
        `INSERT INTO shipping_rates
           (id, region, price_cents, delivery_days, active, created_at, updated_at)
         VALUES (gen_random_uuid(), :region, :price, :days, true, NOW(), NOW())`,
        { replacements: { region, price, days } },
      );
    }

    // Frete congelado no pedido. Solicitações antigas ficam com 0 (o valor
    // cotado delas já incluía o frete).
    await queryInterface.addColumn("print_requests", "shipping_cents", {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
    await queryInterface.addColumn("print_requests", "shipping_days", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn("print_requests", "shipping_region", {
      type: Sequelize.STRING(2),
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("print_requests", "shipping_region");
    await queryInterface.removeColumn("print_requests", "shipping_days");
    await queryInterface.removeColumn("print_requests", "shipping_cents");
    await queryInterface.dropTable("shipping_rates");
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_shipping_rates_region"',
    );
  },
};
