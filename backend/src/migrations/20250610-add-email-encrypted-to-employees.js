'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Employees', 'email_encrypted', {
      type: Sequelize.TEXT,
      allowNull: true,
      comment: 'Email criptografado com novo sistema'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('Employees', 'email_encrypted');
  }
};
