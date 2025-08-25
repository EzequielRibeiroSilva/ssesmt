'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.addColumn('Employees', 'email', {
      type: Sequelize.STRING,
      allowNull: true, // Opcional inicialmente para compatibilidade
      validate: {
        isEmail: true
      },
      comment: 'Email do funcionário para confirmações digitais'
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeColumn('Employees', 'email');
  }
};
