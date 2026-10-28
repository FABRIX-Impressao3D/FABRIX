"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Vitrine editável do vendedor. Nulo = vale o que veio da solicitação
    // aprovada (que fica como histórico, sem ser alterada).
    await queryInterface.addColumn("users", "storefront_bio", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn("users", "storefront_city", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
    await queryInterface.addColumn("users", "storefront_materials", {
      type: Sequelize.ARRAY(Sequelize.TEXT),
      allowNull: true,
    });
    await queryInterface.addColumn("users", "avatar_key", {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
    await queryInterface.addColumn("users", "cover_key", {
      type: Sequelize.STRING(255),
      allowNull: true,
    });

    await queryInterface.sequelize.query(
      "ALTER TYPE enum_uploads_kind ADD VALUE IF NOT EXISTS 'avatar'",
    );
    await queryInterface.sequelize.query(
      "ALTER TYPE enum_uploads_kind ADD VALUE IF NOT EXISTS 'cover'",
    );
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("users", "cover_key");
    await queryInterface.removeColumn("users", "avatar_key");
    await queryInterface.removeColumn("users", "storefront_materials");
    await queryInterface.removeColumn("users", "storefront_city");
    await queryInterface.removeColumn("users", "storefront_bio");

    // O Postgres não remove valor de ENUM: recria o tipo sem avatar e cover.
    await queryInterface.sequelize.transaction(async (transaction) => {
      const run = (sql) => queryInterface.sequelize.query(sql, { transaction });

      await run("DELETE FROM uploads WHERE kind IN ('avatar', 'cover')");
      await run("ALTER TYPE enum_uploads_kind RENAME TO enum_uploads_kind_old");
      await run(
        "CREATE TYPE enum_uploads_kind AS ENUM ('model', 'thumbnail', 'portfolio')",
      );
      await run(
        "ALTER TABLE uploads ALTER COLUMN kind TYPE enum_uploads_kind USING kind::text::enum_uploads_kind",
      );
      await run("DROP TYPE enum_uploads_kind_old");
    });
  },
};
