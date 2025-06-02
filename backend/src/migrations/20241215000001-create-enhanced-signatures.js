'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('EnhancedSignatures', {
      id: {
        allowNull: false,
        primaryKey: true,
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4
      },
      documentId: {
        type: Sequelize.UUID,
        allowNull: false,
        field: 'document_id',
        references: {
          model: 'EquipmentDeliveries',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      userId: {
        type: Sequelize.UUID,
        allowNull: false,
        field: 'user_id',
        references: {
          model: 'Users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      employeeId: {
        type: Sequelize.UUID,
        allowNull: false,
        field: 'employee_id',
        references: {
          model: 'Employees',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      signatureImage: {
        type: Sequelize.TEXT,
        allowNull: false,
        field: 'signature_image'
      },
      signatureType: {
        type: Sequelize.ENUM('delivery', 'return', 'training', 'incident'),
        allowNull: false,
        defaultValue: 'delivery',
        field: 'signature_type'
      },
      timestampData: {
        type: Sequelize.JSONB,
        allowNull: false,
        field: 'timestamp_data',
        comment: 'Timestamp robusto com NTP sync, UTC, local time, timezone'
      },
      geolocationData: {
        type: Sequelize.JSONB,
        allowNull: true,
        field: 'geolocation_data',
        comment: 'Coordenadas GPS, endereço, precisão, validação de área'
      },
      contextMetadata: {
        type: Sequelize.JSONB,
        allowNull: false,
        field: 'context_metadata',
        comment: 'Device fingerprint, IP, user-agent, sessão'
      },
      integrityData: {
        type: Sequelize.JSONB,
        allowNull: false,
        field: 'integrity_data',
        comment: 'Hashes SHA-256, cadeia de integridade, status de verificação'
      },
      verificationCount: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: 'verification_count'
      },
      lastVerification: {
        type: Sequelize.DATE,
        allowNull: true,
        field: 'last_verification'
      },
      status: {
        type: Sequelize.ENUM('pending', 'verified', 'tampered', 'suspicious'),
        allowNull: false,
        defaultValue: 'pending'
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        field: 'created_at'
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        field: 'updated_at'
      }
    });

    // Índices para performance
    await queryInterface.addIndex('EnhancedSignatures', {
      fields: ['document_id'],
      name: 'idx_enhanced_signatures_document'
    });

    await queryInterface.addIndex('EnhancedSignatures', {
      fields: ['user_id'],
      name: 'idx_enhanced_signatures_user'
    });

    await queryInterface.addIndex('EnhancedSignatures', {
      fields: ['employee_id'],
      name: 'idx_enhanced_signatures_employee'
    });

    // Índice GIN para busca em JSONB
    await queryInterface.addIndex('EnhancedSignatures', {
      fields: ['timestamp_data'],
      using: 'gin',
      name: 'idx_enhanced_signatures_timestamp_gin'
    });

    await queryInterface.addIndex('EnhancedSignatures', {
      fields: ['geolocation_data'],
      using: 'gin',
      name: 'idx_enhanced_signatures_geolocation_gin'
    });

    await queryInterface.addIndex('EnhancedSignatures', {
      fields: ['integrity_data'],
      using: 'gin',
      name: 'idx_enhanced_signatures_integrity_gin'
    });

    // Índice para status e verificação
    await queryInterface.addIndex('EnhancedSignatures', {
      fields: ['status', 'created_at'],
      name: 'idx_enhanced_signatures_status_created'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('EnhancedSignatures');
  }
};
