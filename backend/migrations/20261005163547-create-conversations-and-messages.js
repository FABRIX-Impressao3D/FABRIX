"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("conversations", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      creator_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      last_message_at: {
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

    await queryInterface.addConstraint("conversations", {
      fields: ["user_id", "creator_id"],
      type: "unique",
      name: "conversations_one_per_user_and_creator",
    });

    await queryInterface.addConstraint("conversations", {
      fields: ["user_id", "creator_id"],
      type: "check",
      name: "conversations_cannot_be_with_self",
      where: {
        user_id: {
          [Sequelize.Op.ne]: Sequelize.col("creator_id"),
        },
      },
    });

    await queryInterface.addIndex("conversations", ["user_id"], {
      name: "conversations_user_index",
    });

    await queryInterface.addIndex("conversations", ["creator_id"], {
      name: "conversations_creator_index",
    });

    await queryInterface.createTable("conversation_messages", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      conversation_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "conversations",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      sender_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      body: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      read_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex(
      "conversation_messages",
      ["conversation_id", "created_at"],
      { name: "conversation_messages_conversation_created_index" },
    );

    await queryInterface.addIndex(
      "conversation_messages",
      ["sender_id"],
      { name: "conversation_messages_sender_index" },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("conversation_messages");
    await queryInterface.dropTable("conversations");
  },
};