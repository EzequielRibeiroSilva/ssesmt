'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    try {
      // Adicionar o valor 'renovado' ao enum de status
      await queryInterface.sequelize.query(`
        ALTER TYPE "enum_TrainingDeliveries_status" ADD VALUE IF NOT EXISTS 'renovado';
      `);
      
      console.log('✅ Status "renovado" adicionado ao enum com sucesso');
    } catch (error) {
      console.error('❌ Erro ao adicionar status "renovado":', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    try {
      // Não é possível remover valores de um enum no PostgreSQL
      // Seria necessário recriar o enum, mas isso pode quebrar dados existentes
      console.log('⚠️  Não é possível remover valores de enum no PostgreSQL');
    } catch (error) {
      console.error('❌ Erro no rollback:', error);
      throw error;
    }
  }
};
