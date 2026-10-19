"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const run = (sql, options) => queryInterface.sequelize.query(sql, options);

    // Novos valores de enum: o Postgres não deixa usá-los na mesma transação
    // em que são criados, e o sequelize-cli não envolve a migration em uma.
    await run(
      "ALTER TYPE enum_seller_applications_status ADD VALUE IF NOT EXISTS 'draft'",
    );
    await run("ALTER TYPE enum_uploads_kind ADD VALUE IF NOT EXISTS 'portfolio'");

    await queryInterface.addColumn("seller_applications", "document", {
      type: Sequelize.STRING(14),
      allowNull: true,
    });
    await queryInterface.addColumn("seller_applications", "city", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
    await queryInterface.addColumn("seller_applications", "experience", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn("seller_applications", "materials", {
      type: Sequelize.ARRAY(Sequelize.TEXT),
      allowNull: true,
    });
    await queryInterface.addColumn("seller_applications", "capacity", {
      type: Sequelize.STRING(200),
      allowNull: true,
    });
    await queryInterface.addColumn("seller_applications", "portfolio_files", {
      type: Sequelize.JSONB,
      allowNull: false,
      defaultValue: Sequelize.literal("'[]'::jsonb"),
    });
    await queryInterface.addColumn("seller_applications", "protocol", {
      type: Sequelize.STRING(20),
      allowNull: true,
      unique: true,
    });
    await queryInterface.addColumn("seller_applications", "submitted_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });

    // Rascunho parcial: nome da loja e apresentação só são exigidos ao enviar.
    await queryInterface.changeColumn("seller_applications", "store_name", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
    await queryInterface.changeColumn("seller_applications", "bio", {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    // Um rascunho e uma solicitação em análise por usuário, garantidos pelo banco.
    await run(
      "CREATE UNIQUE INDEX seller_applications_one_draft_per_user ON seller_applications (user_id) WHERE status = 'draft'",
    );
    await run(
      "CREATE UNIQUE INDEX seller_applications_one_pending_per_user ON seller_applications (user_id) WHERE status = 'pending'",
    );

    // Protocolo sequencial (SV-AAAA-000123): número único e crescente.
    await run("CREATE SEQUENCE IF NOT EXISTS seller_application_protocol_seq");

    await queryInterface.createTable("seller_application_events", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      application_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "seller_applications", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      type: {
        type: Sequelize.ENUM(
          "submitted",
          "under_review",
          "approved",
          "rejected",
          "resubmitted",
        ),
        allowNull: false,
      },
      note: { type: Sequelize.TEXT, allowNull: true },
      actor_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });
    await queryInterface.addIndex(
      "seller_application_events",
      ["application_id", "created_at"],
      { name: "seller_application_events_timeline_index" },
    );

    // Solicitações antigas: data de envio, protocolo (na ordem em que chegaram)
    // e os eventos que já aconteceram.
    await run("UPDATE seller_applications SET submitted_at = created_at");
    await run(
      `UPDATE seller_applications sa
          SET protocol = 'SV-' || to_char(sa.created_at, 'YYYY') || '-' || lpad(t.n::text, 6, '0')
         FROM (
           SELECT id, nextval('seller_application_protocol_seq') AS n
             FROM (SELECT id FROM seller_applications ORDER BY created_at, id) ordered
         ) t
        WHERE sa.id = t.id`,
    );
    await run(
      `INSERT INTO seller_application_events (id, application_id, type, note, created_at)
       SELECT gen_random_uuid(), id, 'submitted', NULL, created_at FROM seller_applications`,
    );
    await run(
      `INSERT INTO seller_application_events (id, application_id, type, note, created_at)
       SELECT gen_random_uuid(), id,
              CASE status WHEN 'approved' THEN 'approved' ELSE 'rejected' END::enum_seller_application_events_type,
              rejection_reason,
              COALESCE(reviewed_at, updated_at)
         FROM seller_applications
        WHERE status IN ('approved', 'rejected')`,
    );
  },

  async down(queryInterface, Sequelize) {
    const run = (sql, options) => queryInterface.sequelize.query(sql, options);

    await queryInterface.dropTable("seller_application_events");
    await run("DROP TYPE IF EXISTS enum_seller_application_events_type");
    await run("DROP SEQUENCE IF EXISTS seller_application_protocol_seq");
    await run("DROP INDEX IF EXISTS seller_applications_one_pending_per_user");
    await run("DROP INDEX IF EXISTS seller_applications_one_draft_per_user");

    // Rascunhos não existiam antes: somem junto com o status.
    await run("DELETE FROM seller_applications WHERE status = 'draft'");
    await queryInterface.changeColumn("seller_applications", "bio", {
      type: Sequelize.TEXT,
      allowNull: false,
    });
    await queryInterface.changeColumn("seller_applications", "store_name", {
      type: Sequelize.STRING(100),
      allowNull: false,
    });

    for (const column of [
      "submitted_at",
      "protocol",
      "portfolio_files",
      "capacity",
      "materials",
      "experience",
      "city",
      "document",
    ]) {
      await queryInterface.removeColumn("seller_applications", column);
    }

    // O Postgres não remove valor de enum: recria os tipos sem eles.
    await queryInterface.sequelize.transaction(async (transaction) => {
      const t = (sql) => queryInterface.sequelize.query(sql, { transaction });

      await t(
        "ALTER TABLE seller_applications ALTER COLUMN status DROP DEFAULT",
      );
      await t(
        "ALTER TYPE enum_seller_applications_status RENAME TO enum_seller_applications_status_old",
      );
      await t(
        "CREATE TYPE enum_seller_applications_status AS ENUM ('pending', 'approved', 'rejected')",
      );
      await t(
        "ALTER TABLE seller_applications ALTER COLUMN status TYPE enum_seller_applications_status USING status::text::enum_seller_applications_status",
      );
      await t(
        "ALTER TABLE seller_applications ALTER COLUMN status SET DEFAULT 'pending'",
      );
      await t("DROP TYPE enum_seller_applications_status_old");

      await t("DELETE FROM uploads WHERE kind = 'portfolio'");
      await t(
        "ALTER TYPE enum_uploads_kind RENAME TO enum_uploads_kind_old",
      );
      await t("CREATE TYPE enum_uploads_kind AS ENUM ('model', 'thumbnail')");
      await t(
        "ALTER TABLE uploads ALTER COLUMN kind TYPE enum_uploads_kind USING kind::text::enum_uploads_kind",
      );
      await t("DROP TYPE enum_uploads_kind_old");
    });
  },
};
