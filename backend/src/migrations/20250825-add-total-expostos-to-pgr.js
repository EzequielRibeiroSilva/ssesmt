'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('PGRs', 'totalExpostos', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: 'Total de colaboradores expostos aos riscos do PGR'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('PGRs', 'totalExpostos');
  }
};
