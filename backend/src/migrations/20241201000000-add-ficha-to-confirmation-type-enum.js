'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Adicionar o valor 'FICHA' ao enum existente
    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_DigitalConfirmations_type" ADD VALUE 'FICHA';
    `);
  },

  down: async (queryInterface, Sequelize) => {
    // Não é possível remover valores de enum no PostgreSQL
    // Esta migration é irreversível
    console.log('Esta migration não pode ser revertida. O valor FICHA permanecerá no enum.');
  }
};
