'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Criar tabela TrainingAlerts
    await queryInterface.createTable('TrainingAlerts', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true
      },
      EmployeeId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Employees',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'ID do colaborador'
      },
      TrainingDeliveryId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'TrainingDeliveries',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'ID da realização de treinamento'
      },
      type: {
        type: Sequelize.ENUM('renewal', 'expired'),
        allowNull: false,
        comment: 'Tipo do alerta'
      },
      dueDate: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'Data de vencimento'
      },
      message: {
        type: Sequelize.TEXT,
        allowNull: false,
        comment: 'Mensagem do alerta'
      },
      status: {
        type: Sequelize.ENUM('pending', 'resolved'),
        allowNull: false,
        defaultValue: 'pending',
        comment: 'Status do alerta'
      },
      resolvedAt: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data de resolução'
      },
      resolvedBy: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'Users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
        comment: 'Usuário que resolveu'
      },
      priority: {
        type: Sequelize.ENUM('low', 'medium', 'high', 'critical'),
        allowNull: false,
        defaultValue: 'medium',
        comment: 'Prioridade do alerta'
      },
      daysUntilDue: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Dias até vencimento'
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // Criar índices
    await queryInterface.addIndex('TrainingAlerts', ['EmployeeId']);
    await queryInterface.addIndex('TrainingAlerts', ['TrainingDeliveryId']);
    await queryInterface.addIndex('TrainingAlerts', ['type']);
    await queryInterface.addIndex('TrainingAlerts', ['dueDate']);
    await queryInterface.addIndex('TrainingAlerts', ['status']);
    await queryInterface.addIndex('TrainingAlerts', ['priority']);
    await queryInterface.addIndex('TrainingAlerts', ['status', 'dueDate'], {
      name: 'training_alert_status_due_idx'
    });
    await queryInterface.addIndex('TrainingAlerts', ['EmployeeId', 'status'], {
      name: 'training_alert_employee_status_idx'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('TrainingAlerts');
  }
};
