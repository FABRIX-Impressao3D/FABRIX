"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(
      "ALTER TYPE enum_content_reports_target_type ADD VALUE IF NOT EXISTS 'model'",
    );
  },

  async down(queryInterface) {
    // O Postgres não remove valor de enum: recria o tipo sem 'model'.
    // Denúncias de modelo são apagadas, pois não cabem mais no tipo.
    await queryInterface.sequelize.transaction(async (transaction) => {
      const run = (sql) => queryInterface.sequelize.query(sql, { transaction });

      await run("DELETE FROM content_reports WHERE target_type = 'model'");
      await run(
        "ALTER TYPE enum_content_reports_target_type RENAME TO enum_content_reports_target_type_old",
      );
      await run(
        "CREATE TYPE enum_content_reports_target_type AS ENUM ('comment', 'message')",
      );
      await run(
        "ALTER TABLE content_reports ALTER COLUMN target_type TYPE enum_content_reports_target_type USING target_type::text::enum_content_reports_target_type",
      );
      await run("DROP TYPE enum_content_reports_target_type_old");
    });
  },
};
