"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Resultado da análise da malha, feita no servidor logo após o upload.
    await queryInterface.addColumn("uploads", "analysis", {
      type: Sequelize.JSONB,
      allowNull: true,
    });

    await queryInterface.addColumn("print_requests", "analysis", {
      type: Sequelize.JSONB,
      allowNull: true,
    });
    await queryInterface.addColumn("print_requests", "scale_percent", {
      type: Sequelize.DECIMAL(7, 2),
      allowNull: false,
      defaultValue: 100,
    });
    // { x, y, z } em mm, já com a escala aplicada.
    await queryInterface.addColumn("print_requests", "final_size_mm", {
      type: Sequelize.JSONB,
      allowNull: true,
    });
    // Volume de uma peça, já com a escala aplicada.
    await queryInterface.addColumn("print_requests", "volume_cm3", {
      type: Sequelize.DECIMAL(12, 3),
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("print_requests", "volume_cm3");
    await queryInterface.removeColumn("print_requests", "final_size_mm");
    await queryInterface.removeColumn("print_requests", "scale_percent");
    await queryInterface.removeColumn("print_requests", "analysis");
    await queryInterface.removeColumn("uploads", "analysis");
  },
};
