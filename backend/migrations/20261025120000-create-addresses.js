"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("addresses", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      // "Casa", "Trabalho"...
      label: { type: Sequelize.STRING(30), allowNull: true },
      recipient: { type: Sequelize.STRING(120), allowNull: false },
      phone: { type: Sequelize.STRING(11), allowNull: true },
      cep: { type: Sequelize.STRING(8), allowNull: false },
      street: { type: Sequelize.STRING(150), allowNull: false },
      number: { type: Sequelize.STRING(20), allowNull: false },
      complement: { type: Sequelize.STRING(80), allowNull: true },
      district: { type: Sequelize.STRING(80), allowNull: false },
      city: { type: Sequelize.STRING(80), allowNull: false },
      state: { type: Sequelize.STRING(2), allowNull: false },
      is_default: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.addIndex("addresses", ["user_id"], {
      name: "addresses_user_id_idx",
    });

    // No máximo um endereço principal por usuário.
    await queryInterface.sequelize.query(
      `CREATE UNIQUE INDEX addresses_one_default_per_user
         ON addresses (user_id) WHERE is_default`,
    );

    // O pedido guarda uma cópia do destino: editar ou apagar o endereço
    // cadastrado depois não muda para onde a peça já foi enviada.
    await queryInterface.addColumn("print_requests", "shipping_to", {
      type: Sequelize.JSONB,
      allowNull: true,
    });
    await queryInterface.addColumn("print_requests", "address_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "addresses", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("print_requests", "address_id");
    await queryInterface.removeColumn("print_requests", "shipping_to");
    await queryInterface.dropTable("addresses");
  },
};
