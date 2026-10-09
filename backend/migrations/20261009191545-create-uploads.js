"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("uploads", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      owner_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      file_key: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
      },
      kind: {
        type: Sequelize.ENUM("model", "thumbnail"),
        allowNull: false,
      },
      original_name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      content_type: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      size_bytes: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("uploads", ["owner_id"]);

    // Modelos que já existem ganham um registro de upload, para o vendedor
    // continuar podendo editá-los.
    await queryInterface.sequelize.query(`
      INSERT INTO uploads (id, owner_id, file_key, kind, original_name, content_type, size_bytes)
      SELECT gen_random_uuid(), seller_id, file_key, 'model', file_key, 'application/octet-stream', 0
      FROM digital_models
      ON CONFLICT (file_key) DO NOTHING
    `);

    // Um arquivo pertence a um único modelo.
    await queryInterface.addIndex("digital_models", ["file_key"], {
      unique: true,
      name: "digital_models_file_key_unique",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      "digital_models",
      "digital_models_file_key_unique",
    );
    await queryInterface.dropTable("uploads");
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_uploads_kind";',
    );
  },
};
