"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Só dígitos. Nullable: o CPF é opcional e as contas antigas não têm.
    await queryInterface.addColumn("users", "cpf", {
      type: Sequelize.STRING(11),
      allowNull: true,
    });

    // Único apenas entre os preenchidos (vários usuários podem ter NULL).
    await queryInterface.addIndex("users", ["cpf"], {
      name: "users_cpf_unique_index",
      unique: true,
      where: { cpf: { [Sequelize.Op.ne]: null } },
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("users", "users_cpf_unique_index");
    await queryInterface.removeColumn("users", "cpf");
  },
};
