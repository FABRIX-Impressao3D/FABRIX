"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("newsletter_subscribers", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      email: {
        type: Sequelize.STRING(254),
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM("pending", "active", "unsubscribed"),
        allowNull: false,
        defaultValue: "pending",
      },
      // Só o hash fica no banco: o token de confirmação vai apenas no e-mail.
      confirm_token_hash: {
        type: Sequelize.STRING(64),
        allowNull: true,
      },
      confirm_expires_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      // Vai em claro porque precisa aparecer nos links dos e-mails futuros.
      unsubscribe_token: {
        type: Sequelize.STRING(64),
        allowNull: false,
        unique: true,
      },
      confirmed_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      unsubscribed_at: {
        type: Sequelize.DATE,
        allowNull: true,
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

    // Um e-mail só aparece uma vez, sem diferenciar maiúsculas.
    await queryInterface.sequelize.query(
      "CREATE UNIQUE INDEX newsletter_subscribers_email_lower_index ON newsletter_subscribers (lower(email))",
    );
    await queryInterface.addIndex("newsletter_subscribers", ["confirm_token_hash"], {
      name: "newsletter_subscribers_confirm_token_index",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("newsletter_subscribers");
    await queryInterface.sequelize.query(
      "DROP TYPE IF EXISTS enum_newsletter_subscribers_status",
    );
  },
};
