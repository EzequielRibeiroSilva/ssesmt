'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('UserSettings', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      userId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        unique: true
      },
      analyticsSettings: {
        type: Sequelize.JSONB,
        allowNull: true,
        defaultValue: {}
      },
      dashboardSettings: {
        type: Sequelize.JSONB,
        allowNull: true,
        defaultValue: {}
      },
      notificationSettings: {
        type: Sequelize.JSONB,
        allowNull: true,
        defaultValue: {}
      },
      uiSettings: {
        type: Sequelize.JSONB,
        allowNull: true,
        defaultValue: {}
      },
      privacySettings: {
        type: Sequelize.JSONB,
        allowNull: true,
        defaultValue: {}
      },
      lastUpdated: {
        type: Sequelize.DATE,
        allowNull: true
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    // Criar índice para melhor performance
    await queryInterface.addIndex('UserSettings', ['userId'], {
      name: 'idx_user_settings_user_id',
      unique: true
    });

    console.log('✅ Tabela UserSettings criada com sucesso!');
  },

  down: async (queryInterface, Sequelize) => {
    // Remover índice primeiro
    await queryInterface.removeIndex('UserSettings', 'idx_user_settings_user_id');
    
    // Remover tabela
    await queryInterface.dropTable('UserSettings');
    
    console.log('❌ Tabela UserSettings removida!');
  }
};
