"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const columns = await queryInterface.describeTable("orders");

    if (columns.buyerId && !columns.buyer_id) {
      await queryInterface.renameColumn("orders", "buyerId", "buyer_id");
    }
  },

  async down(queryInterface) {
    const columns = await queryInterface.describeTable("orders");

    if (columns.buyer_id && !columns.buyerId) {
      await queryInterface.renameColumn("orders", "buyer_id", "buyerId");
    }
  },
};
