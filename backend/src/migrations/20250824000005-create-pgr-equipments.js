'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('PGREquipments', {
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
      equipmentId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Equipment',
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
      obrigatorio: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      observacoes: {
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
    await queryInterface.addIndex('PGREquipments', ['pgrId']);
    await queryInterface.addIndex('PGREquipments', ['equipmentId']);
    await queryInterface.addIndex('PGREquipments', ['functionId']);
    
    // Constraint única para evitar duplicatas
    await queryInterface.addConstraint('PGREquipments', {
      fields: ['pgrId', 'equipmentId', 'functionId'],
      type: 'unique',
      name: 'unique_pgr_equipment_function'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('PGREquipments');
  }
};
