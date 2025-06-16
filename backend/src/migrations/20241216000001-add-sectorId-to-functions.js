'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Functions', 'sectorId', {
      type: Sequelize.UUID,
      allowNull: true,
      references: {
        model: 'Sectors',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
      comment: 'ID do setor ao qual a função pertence'
    });

    // Adicionar índice para melhor performance
    await queryInterface.addIndex('Functions', ['sectorId'], {
      name: 'idx_functions_sector_id'
    });
  },

  async down(queryInterface, Sequelize) {
    // Remover índice primeiro
    await queryInterface.removeIndex('Functions', 'idx_functions_sector_id');
    
    // Remover coluna
    await queryInterface.removeColumn('Functions', 'sectorId');
  }
};
