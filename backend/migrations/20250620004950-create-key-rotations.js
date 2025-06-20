'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('KeyRotations', {
      id: {
        allowNull: false,
        primaryKey: true,
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4
      },
      executedBy: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      keyType: {
        type: Sequelize.ENUM('jwt', 'encryption', 'both'),
        allowNull: false
      },
      jwtKeyHash: {
        type: Sequelize.STRING(64),
        allowNull: true
      },
      encryptionKeyHash: {
        type: Sequelize.STRING(64),
        allowNull: true
      },
      status: {
        type: Sequelize.ENUM('success', 'error', 'rollback'),
        allowNull: false
      },
      errorMessage: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      validationResults: {
        type: Sequelize.JSONB,
        allowNull: true
      },
      rollbackData: {
        type: Sequelize.JSONB,
        allowNull: true
      },
      executionTime: {
        type: Sequelize.INTEGER,
        allowNull: true
      },
      ipAddress: {
        type: Sequelize.STRING(45),
        allowNull: true
      },
      userAgent: {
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

    // Criar índices
    await queryInterface.addIndex('KeyRotations', ['executedBy']);
    await queryInterface.addIndex('KeyRotations', ['status']);
    await queryInterface.addIndex('KeyRotations', ['keyType']);
    await queryInterface.addIndex('KeyRotations', ['createdAt']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('KeyRotations');
  }
};
