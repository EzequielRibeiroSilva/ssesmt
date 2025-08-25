'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('DigitalConfirmations', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true
      },
      token: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
        comment: 'Token único para confirmação'
      },
      type: {
        type: Sequelize.ENUM('EPI', 'TRAINING', 'ALERT', 'AUDIT'),
        allowNull: false,
        comment: 'Tipo de confirmação (EPI/Treinamento/Alerta/Auditoria)'
      },
      employeeId: {
        type: Sequelize.UUID,
        allowNull: false,
        comment: 'ID do funcionário que deve confirmar',
        references: {
          model: 'Employees',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      documentId: {
        type: Sequelize.UUID,
        allowNull: false,
        comment: 'ID do documento/registro relacionado'
      },
      email: {
        type: Sequelize.STRING,
        allowNull: false,
        validate: {
          isEmail: true
        },
        comment: 'Email para onde foi enviada a confirmação'
      },
      cpf: {
        type: Sequelize.TEXT,
        allowNull: false,
        comment: 'CPF criptografado do funcionário para validação'
      },
      status: {
        type: Sequelize.ENUM('pending', 'confirmed', 'expired', 'failed'),
        allowNull: false,
        defaultValue: 'pending',
        comment: 'Status da confirmação'
      },
      confirmedAt: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data e hora da confirmação'
      },
      expiresAt: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'Data e hora de expiração do token'
      },
      metadata: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Metadados adicionais (geolocalização, dispositivo, etc.)'
      },
      ipAddress: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'IP de onde foi confirmado'
      },
      userAgent: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'User agent do navegador'
      },
      confirmationData: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Dados adicionais da confirmação (geolocalização, timestamp, etc.)'
      },
      attemptCount: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Número de tentativas de confirmação'
      },
      lastAttemptAt: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data da última tentativa'
      },
      CompanyId: {
        type: Sequelize.UUID,
        allowNull: false,
        comment: 'ID da empresa proprietária',
        references: {
          model: 'Companies',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      UnitId: {
        type: Sequelize.UUID,
        allowNull: true,
        comment: 'ID da unidade (opcional)',
        references: {
          model: 'Units',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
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

    // Criar índices para performance
    await queryInterface.addIndex('DigitalConfirmations', ['token'], {
      unique: true,
      name: 'digital_confirmations_token_unique'
    });

    await queryInterface.addIndex('DigitalConfirmations', ['employeeId'], {
      name: 'digital_confirmations_employee_id_idx'
    });

    await queryInterface.addIndex('DigitalConfirmations', ['status'], {
      name: 'digital_confirmations_status_idx'
    });

    await queryInterface.addIndex('DigitalConfirmations', ['type'], {
      name: 'digital_confirmations_type_idx'
    });

    await queryInterface.addIndex('DigitalConfirmations', ['CompanyId'], {
      name: 'digital_confirmations_company_id_idx'
    });

    await queryInterface.addIndex('DigitalConfirmations', ['expiresAt'], {
      name: 'digital_confirmations_expires_at_idx'
    });

    await queryInterface.addIndex('DigitalConfirmations', ['status', 'expiresAt'], {
      name: 'digital_confirmations_active_idx'
    });

    await queryInterface.addIndex('DigitalConfirmations', ['CompanyId', 'type', 'status'], {
      name: 'digital_confirmations_company_type_status_idx'
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('DigitalConfirmations');
  }
};
