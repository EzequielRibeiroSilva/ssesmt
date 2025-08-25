'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔧 Adicionando campo isPcd na tabela Employees...');

      // Adicionar campo isPcd na tabela Employees
      await queryInterface.addColumn('Employees', 'isPcd', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Indica se o colaborador é Pessoa com Deficiência (PCD)'
      }, { transaction });

      // Criar índice para consultas eficientes
      await queryInterface.addIndex('Employees', ['isPcd'], {
        name: 'idx_employees_is_pcd',
        transaction
      });

      console.log('✅ Campo isPcd adicionado na tabela Employees!');
      await transaction.commit();
    } catch (error) {
      console.error('❌ Erro ao adicionar campo isPcd:', error);
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔧 Removendo campo isPcd da tabela Employees...');

      // Remover índice primeiro
      await queryInterface.removeIndex('Employees', 'idx_employees_is_pcd', { transaction });
      
      // Remover coluna
      await queryInterface.removeColumn('Employees', 'isPcd', { transaction });

      console.log('✅ Campo isPcd removido da tabela Employees!');
      await transaction.commit();
    } catch (error) {
      console.error('❌ Erro ao remover campo isPcd:', error);
      await transaction.rollback();
      throw error;
    }
  }
};
