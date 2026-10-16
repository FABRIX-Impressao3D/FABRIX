"use strict";

const { randomUUID } = require("node:crypto");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    await queryInterface.bulkInsert(
      "categories",
      [
        {
          id: randomUUID(),
          name: "Casa e Decoração",
          slug: "casa-decoracao",
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          name: "Organização",
          slug: "organizacao",
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          name: "Ferramentas",
          slug: "ferramentas",
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          name: "Brinquedos e Jogos",
          slug: "brinquedos-jogos",
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          name: "Miniaturas",
          slug: "miniaturas",
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          name: "Eletrônicos",
          slug: "eletronicos",
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          name: "Automotivo",
          slug: "automotivo",
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          name: "Cosplay",
          slug: "cosplay",
          created_at: now,
          updated_at: now,
        },
      ],
      {},
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("categories", null, {});
  },
};
