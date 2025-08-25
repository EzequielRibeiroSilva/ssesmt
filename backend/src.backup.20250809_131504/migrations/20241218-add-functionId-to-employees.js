'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('Employees', 'functionId', {
      type: Sequelize.UUID,
      allowNull: true,
      comment: 'ID da função estruturada do colaborador',
      references: {
        model: 'Functions',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    });

    // Criar índice para melhor performance
    await queryInterface.addIndex('Employees', ['functionId'], {
      name: 'idx_employees_function_id'
    });
  },

  down: async (queryInterface, Sequelize) => {
    // Remover índice primeiro
    await queryInterface.removeIndex('Employees', 'idx_employees_function_id');
    
    // Remover coluna
    await queryInterface.removeColumn('Employees', 'functionId');
  }
};
