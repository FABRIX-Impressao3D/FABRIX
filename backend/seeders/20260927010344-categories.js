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
          name: "Home & Decor",
          slug: "home-decor",
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          name: "Organization",
          slug: "organization",
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          name: "Tools",
          slug: "tools",
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          name: "Toys & Games",
          slug: "toys-games",
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          name: "Miniatures",
          slug: "miniatures",
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          name: "Electronics",
          slug: "electronics",
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          name: "Automotive",
          slug: "automotive",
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
