'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('AuditLogs', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      // Quem fez a ação
      userId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      userEmail: {
        type: Sequelize.STRING,
        allowNull: false
      },
      userName: {
        type: Sequelize.STRING,
        allowNull: true
      },
      // O que foi feito
      action: {
        type: Sequelize.ENUM(
          'LOGIN',
          'LOGOUT',
          'EMPLOYEE_CREATE',
          'EMPLOYEE_UPDATE',
          'EMPLOYEE_DELETE',
          'EPI_DELIVERY_CREATE',
          'EPI_DELIVERY_UPDATE',
          'EPI_DELIVERY_DELETE',
          'EQUIPMENT_CREATE',
          'EQUIPMENT_UPDATE',
          'EQUIPMENT_DELETE',
          'ALERT_RESOLVE',
          'REPORT_GENERATE',
          'PROFILE_UPDATE',
          'PASSWORD_CHANGE',
          'UNIT_CREATE',
          'UNIT_UPDATE',
          'UNIT_DELETE'
        ),
        allowNull: false
      },
      // Em qual recurso
      resourceType: {
        type: Sequelize.ENUM(
          'USER',
          'EMPLOYEE',
          'EQUIPMENT',
          'EPI_DELIVERY',
          'ALERT',
          'REPORT',
          'UNIT',
          'SYSTEM'
        ),
        allowNull: false
      },
      resourceId: {
        type: Sequelize.UUID,
        allowNull: true
      },
      resourceName: {
        type: Sequelize.STRING,
        allowNull: true
      },
      // Detalhes da ação
      description: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      // Dados antes e depois (para updates)
      oldValues: {
        type: Sequelize.JSONB,
        allowNull: true
      },
      newValues: {
        type: Sequelize.JSONB,
        allowNull: true
      },
      // Contexto técnico
      ipAddress: {
        type: Sequelize.INET,
        allowNull: true
      },
      userAgent: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      // Contexto de negócio
      companyId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'Companies',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      unitId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'Units',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      // Metadados
      success: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      errorMessage: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      duration: {
        type: Sequelize.INTEGER,
        allowNull: true
      },
      // Timestamps
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    // Criar índices para melhor performance
    await queryInterface.addIndex('AuditLogs', ['userId']);
    await queryInterface.addIndex('AuditLogs', ['action']);
    await queryInterface.addIndex('AuditLogs', ['resourceType']);
    await queryInterface.addIndex('AuditLogs', ['companyId']);
    await queryInterface.addIndex('AuditLogs', ['unitId']);
    await queryInterface.addIndex('AuditLogs', ['createdAt']);
    await queryInterface.addIndex('AuditLogs', ['success']);
    
    // Índice composto para consultas comuns
    await queryInterface.addIndex('AuditLogs', ['companyId', 'createdAt']);
    await queryInterface.addIndex('AuditLogs', ['companyId', 'action']);
    await queryInterface.addIndex('AuditLogs', ['companyId', 'resourceType']);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('AuditLogs');
  }
};
