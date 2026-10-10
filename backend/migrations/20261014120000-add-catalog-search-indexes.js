"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const run = (sql) => queryInterface.sequelize.query(sql);

    // Busca por trecho (ILIKE '%texto%') sem índice varre a tabela inteira.
    // O índice trigram deixa o Postgres usar o índice para esse tipo de busca.
    await run("CREATE EXTENSION IF NOT EXISTS pg_trgm");

    await run(
      "CREATE INDEX IF NOT EXISTS digital_models_title_trgm_idx ON digital_models USING gin (title gin_trgm_ops)",
    );
    await run(
      "CREATE INDEX IF NOT EXISTS digital_models_description_trgm_idx ON digital_models USING gin (description gin_trgm_ops)",
    );

    // Filtro e ordenação por preço dentro dos publicados.
    await run(
      "CREATE INDEX IF NOT EXISTS digital_models_status_price_idx ON digital_models (status, price_cents)",
    );
  },

  async down(queryInterface) {
    const run = (sql) => queryInterface.sequelize.query(sql);

    await run("DROP INDEX IF EXISTS digital_models_status_price_idx");
    await run("DROP INDEX IF EXISTS digital_models_description_trgm_idx");
    await run("DROP INDEX IF EXISTS digital_models_title_trgm_idx");
    // A extensão pg_trgm fica instalada: outras partes do banco podem usá-la.
  },
};
