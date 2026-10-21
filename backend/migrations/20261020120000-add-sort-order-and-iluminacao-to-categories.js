"use strict";

// Ordem de exibição (Figma primeiro, depois o restante).
const ORDER = [
  "casa-decoracao",
  "organizacao",
  "iluminacao",
  "miniaturas",
  "brinquedos-jogos",
  "cosplay",
  "eletronicos",
  "ferramentas",
  "automotivo",
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("categories", "sort_order", {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });

    const run = (sql, replacements) =>
      queryInterface.sequelize.query(sql, { replacements });

    // Não duplica se a categoria já existir (banco que já a tenha criado).
    await run(
      `INSERT INTO categories (id, name, slug, created_at, updated_at)
       SELECT gen_random_uuid(), 'Iluminação', 'iluminacao', NOW(), NOW()
       WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'iluminacao')`,
    );

    for (const [index, slug] of ORDER.entries()) {
      await run("UPDATE categories SET sort_order = :position WHERE slug = :slug", {
        position: index + 1,
        slug,
      });
    }
  },

  async down(queryInterface) {
    // Só remove a categoria se ninguém a usa; senão ela permanece.
    await queryInterface.sequelize.query(
      `DELETE FROM categories
       WHERE slug = 'iluminacao'
         AND NOT EXISTS (
           SELECT 1 FROM digital_model_categories dmc
           WHERE dmc.category_id = categories.id
         )`,
    );

    await queryInterface.removeColumn("categories", "sort_order");
  },
};
