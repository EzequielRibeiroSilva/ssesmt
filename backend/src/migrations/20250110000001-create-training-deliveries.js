'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Criar tabela TrainingDeliveries
    await queryInterface.createTable('TrainingDeliveries', {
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
      TrainingId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Trainings',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'ID do treinamento'
      },
      trainingDate: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'Data de realização'
      },
      instructorName: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: 'Nome do instrutor'
      },
      instructorEntity: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Empresa/Instituição do instrutor'
      },
      certificateFile: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Caminho do certificado'
      },
      certificateOriginalName: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Nome original do arquivo'
      },
      validityMonths: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: 'Validade em meses'
      },
      expirationDate: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'Data de vencimento'
      },
      nextTrainingDate: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Próximo treinamento'
      },
      employeeSignature: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Assinatura digital'
      },
      employeeConfirmation: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Confirmação do colaborador'
      },
      confirmationDate: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data da confirmação'
      },
      status: {
        type: Sequelize.ENUM('ativo', 'vencido', 'cancelado'),
        allowNull: false,
        defaultValue: 'ativo',
        comment: 'Status do treinamento'
      },
      registeredBy: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
        comment: 'Usuário que registrou'
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Observações'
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
    await queryInterface.addIndex('TrainingDeliveries', ['EmployeeId']);
    await queryInterface.addIndex('TrainingDeliveries', ['TrainingId']);
    await queryInterface.addIndex('TrainingDeliveries', ['trainingDate']);
    await queryInterface.addIndex('TrainingDeliveries', ['expirationDate']);
    await queryInterface.addIndex('TrainingDeliveries', ['status']);
    await queryInterface.addIndex('TrainingDeliveries', ['EmployeeId', 'trainingDate'], {
      name: 'training_delivery_employee_date_idx'
    });
    await queryInterface.addIndex('TrainingDeliveries', ['status', 'expirationDate'], {
      name: 'training_delivery_status_expiration_idx'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('TrainingDeliveries');
  }
};
