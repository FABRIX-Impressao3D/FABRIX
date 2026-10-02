"use strict";

/** @type {import("sequelize-cli").Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("creator_follows", {
      follower_id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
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
        primaryKey: true,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("creator_follows", ["creator_id"]);

    await queryInterface.addConstraint("creator_follows", {
      fields: ["follower_id", "creator_id"],
      type: "check",
      name: "creator_follows_cannot_follow_self",
      where: {
        follower_id: {
          [Sequelize.Op.ne]: Sequelize.col("creator_id"),
        },
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("creator_follows");
  },
};
