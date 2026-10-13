"use strict";

// [slug antigo (inglês), slug novo, nome novo]
const CATEGORIES = [
  ["home-decor", "casa-decoracao", "Casa e Decoração"],
  ["organization", "organizacao", "Organização"],
  ["tools", "ferramentas", "Ferramentas"],
  ["toys-games", "brinquedos-jogos", "Brinquedos e Jogos"],
  ["miniatures", "miniaturas", "Miniaturas"],
  ["electronics", "eletronicos", "Eletrônicos"],
  ["automotive", "automotivo", "Automotivo"],
  ["cosplay", "cosplay", "Cosplay"],
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    for (const [oldSlug, slug, name] of CATEGORIES) {
      await queryInterface.sequelize.query(
        "UPDATE categories SET name = :name, slug = :slug, updated_at = :now WHERE slug = :oldSlug",
        { replacements: { name, slug, oldSlug, now } },
      );
    }
  },

  async down(queryInterface) {
    const original = {
      "home-decor": "Home & Decor",
      "organization": "Organization",
      "tools": "Tools",
      "toys-games": "Toys & Games",
      "miniatures": "Miniatures",
      "electronics": "Electronics",
      "automotive": "Automotive",
      "cosplay": "Cosplay",
    };
    const now = new Date();
    for (const [oldSlug, slug] of CATEGORIES) {
      await queryInterface.sequelize.query(
        "UPDATE categories SET name = :name, slug = :oldSlug, updated_at = :now WHERE slug = :slug",
        { replacements: { name: original[oldSlug], slug, oldSlug, now } },
      );
    }
  },
};
