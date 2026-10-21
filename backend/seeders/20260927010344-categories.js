"use strict";

// Ordem de exibição: a do Figma primeiro (Header = 5 primeiras), depois o resto.
const CATEGORIES = [
  ["Casa e Decoração", "casa-decoracao"],
  ["Organização", "organizacao"],
  ["Iluminação", "iluminacao"],
  ["Miniaturas", "miniaturas"],
  ["Brinquedos e Jogos", "brinquedos-jogos"],
  ["Cosplay", "cosplay"],
  ["Eletrônicos", "eletronicos"],
  ["Ferramentas", "ferramentas"],
  ["Automotivo", "automotivo"],
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  // Idempotente por slug: a migration que cria "Iluminação" pode já ter
  // rodado, e rodar o seeder de novo não deve falhar nem duplicar.
  async up(queryInterface) {
    for (const [index, [name, slug]] of CATEGORIES.entries()) {
      await queryInterface.sequelize.query(
        `INSERT INTO categories (id, name, slug, sort_order, created_at, updated_at)
         VALUES (gen_random_uuid(), :name, :slug, :position, NOW(), NOW())
         ON CONFLICT (slug) DO UPDATE
           SET name = EXCLUDED.name,
               sort_order = EXCLUDED.sort_order,
               updated_at = NOW()`,
        { replacements: { name, slug, position: index + 1 } },
      );
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("categories", null, {});
  },
};
