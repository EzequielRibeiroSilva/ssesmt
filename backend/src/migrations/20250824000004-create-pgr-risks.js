'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('PGRRisks', {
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
      riskId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Risks',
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
      nivelRisco: {
        type: Sequelize.ENUM('baixo', 'medio', 'alto', 'critico'),
        allowNull: true
      },
      medidasControle: {
        type: Sequelize.TEXT,
        allowNull: true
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
    await queryInterface.addIndex('PGRRisks', ['pgrId']);
    await queryInterface.addIndex('PGRRisks', ['riskId']);
    await queryInterface.addIndex('PGRRisks', ['functionId']);
    
    // Constraint única para evitar duplicatas
    await queryInterface.addConstraint('PGRRisks', {
      fields: ['pgrId', 'riskId', 'functionId'],
      type: 'unique',
      name: 'unique_pgr_risk_function'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('PGRRisks');
  }
};
