'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔧 Adicionando campo functionId na tabela Employees...');

      // Adicionar campo functionId na tabela Employees
      await queryInterface.addColumn('Employees', 'functionId', {
        type: Sequelize.UUID,
        allowNull: true, // Permitir null para compatibilidade com dados existentes
        references: {
          model: 'Functions',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL', // Se função for excluída, manter colaborador mas sem função
        comment: 'ID da função do colaborador'
      }, { transaction });

      // Criar índice para performance
      await queryInterface.addIndex('Employees', ['functionId'], {
        name: 'idx_employees_function_id',
        transaction
      });

      console.log('✅ Campo functionId adicionado na tabela Employees!');
      await transaction.commit();
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao adicionar campo functionId:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔄 Removendo campo functionId da tabela Employees...');

      // Remover índice
      await queryInterface.removeIndex('Employees', 'idx_employees_function_id', { transaction });

      // Remover campo
      await queryInterface.removeColumn('Employees', 'functionId', { transaction });

      console.log('✅ Campo functionId removido da tabela Employees!');
      await transaction.commit();
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao remover campo functionId:', error);
      throw error;
    }
  }
};
