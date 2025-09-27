'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    try {
      console.log('🔄 Adicionando EMPLOYEE_BULK_IMPORT ao enum de auditoria...');
      
      // Adicionar o valor 'EMPLOYEE_BULK_IMPORT' ao enum existente
      await queryInterface.sequelize.query(`
        ALTER TYPE "enum_AuditLogs_action" ADD VALUE IF NOT EXISTS 'EMPLOYEE_BULK_IMPORT';
      `);
      
      console.log('✅ EMPLOYEE_BULK_IMPORT adicionado ao enum com sucesso');
    } catch (error) {
      console.error('❌ Erro ao adicionar EMPLOYEE_BULK_IMPORT ao enum:', error);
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
