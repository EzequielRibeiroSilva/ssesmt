'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('PGRFunctions', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      pgrId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'PGRs',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      functionId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Functions',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      sectorId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Sectors',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      numeroColaboradores: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });

    // Adicionar índices
    await queryInterface.addIndex('PGRFunctions', ['pgrId']);
    await queryInterface.addIndex('PGRFunctions', ['functionId']);
    await queryInterface.addIndex('PGRFunctions', ['sectorId']);
    
    // Constraint única para evitar duplicatas
    await queryInterface.addConstraint('PGRFunctions', {
      fields: ['pgrId', 'functionId', 'sectorId'],
      type: 'unique',
      name: 'unique_pgr_function_sector'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('PGRFunctions');
  }
};
