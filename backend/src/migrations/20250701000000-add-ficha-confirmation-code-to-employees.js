'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Employees', 'fichaConfirmationCode', {
      type: Sequelize.STRING,
      allowNull: true,
      comment: 'Código de confirmação digital da ficha de EPI (ex: CONF-FICHA-20250701-XXXX)'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('Employees', 'fichaConfirmationCode');
  }
};
