'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Adicionar campo unitId à tabela PGRs
    await queryInterface.addColumn('PGRs', 'unitId', {
      type: Sequelize.UUID,
      allowNull: true, // Permitir null para compatibilidade com PGRs antigos
      references: {
        model: 'Units',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
      comment: 'ID da unidade específica (filial) do PGR'
    });

    // Adicionar índice para performance
    await queryInterface.addIndex('PGRs', ['unitId']);

    console.log('✅ Campo unitId adicionado à tabela PGRs com sucesso');
  },

  async down(queryInterface, Sequelize) {
    // Remover índice primeiro
    await queryInterface.removeIndex('PGRs', ['unitId']);
    
    // Remover campo unitId
    await queryInterface.removeColumn('PGRs', 'unitId');
    
    console.log('✅ Campo unitId removido da tabela PGRs');
  }
};
