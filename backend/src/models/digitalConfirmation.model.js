const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const DigitalConfirmation = sequelize.define('DigitalConfirmation', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    token: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      comment: 'Token único para confirmação'
    },
    type: {
      type: DataTypes.ENUM('EPI', 'TRAINING', 'ALERT', 'AUDIT', 'FICHA'),
      allowNull: false,
      comment: 'Tipo de confirmação (EPI/Treinamento/Alerta/Auditoria/Ficha)'
    },
    employeeId: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: 'ID do funcionário que deve confirmar'
    },
    documentId: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: 'ID do documento/registro relacionado'
    },
    whatsappNumber: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Número de WhatsApp para onde foi enviada a confirmação'
    },
    cpf: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'CPF do funcionário para validação'
    },
    status: {
      type: DataTypes.ENUM('pending', 'confirmed', 'expired', 'failed'),
      allowNull: false,
      defaultValue: 'pending',
      comment: 'Status da confirmação'
    },
    confirmedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Data e hora da confirmação'
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: 'Data e hora de expiração do token'
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Metadados adicionais (geolocalização, dispositivo, etc.)'
    },
    // Campos para auditoria e rastreabilidade
    ipAddress: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'IP de onde foi confirmado'
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'User agent do navegador'
    },
    confirmationData: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Dados adicionais da confirmação (geolocalização, timestamp, etc.)'
    },
    // Campos para controle de tentativas
    attemptCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: 'Número de tentativas de confirmação'
    },
    lastAttemptAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Data da última tentativa'
    },
    // Campo para isolamento por empresa
    CompanyId: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: 'ID da empresa proprietária'
    },
    // Campo para isolamento por unidade
    UnitId: {
      type: DataTypes.UUID,
      allowNull: true,
      comment: 'ID da unidade (opcional)'
    },
    // Campos para geocodificação
    geocodedAddress: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço amigável convertido das coordenadas via geocodificação'
    },
    geocodingDate: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Data/hora quando a geocodificação foi processada'
    },
    geocodingStatus: {
      type: DataTypes.ENUM('pending', 'success', 'failed'),
      allowNull: false,
      defaultValue: 'pending',
      comment: 'Status do processamento de geocodificação'
    }
  }, {
    timestamps: true,
    indexes: [
      {
        fields: ['token'],
        unique: true
      },
      {
        fields: ['employeeId']
      },
      {
        fields: ['status']
      },
      {
        fields: ['type']
      },
      {
        fields: ['CompanyId']
      },
      {
        fields: ['expiresAt']
      },
      {
        name: 'digital_confirmation_active_idx',
        fields: ['status', 'expiresAt']
      },
      {
        name: 'digital_confirmation_company_type_idx',
        fields: ['CompanyId', 'type', 'status']
      },
      {
        name: 'digital_confirmation_geocoding_status_idx',
        fields: ['geocodingStatus']
      }
    ],
    hooks: {
      beforeCreate: (confirmation) => {
        // Gerar token único se não fornecido
        if (!confirmation.token) {
          const crypto = require('crypto');
          confirmation.token = crypto.randomBytes(32).toString('hex');
        }
        
        // Definir expiração padrão se não fornecida (7 dias)
        if (!confirmation.expiresAt) {
          const expirationDate = new Date();
          expirationDate.setDate(expirationDate.getDate() + 7);
          confirmation.expiresAt = expirationDate;
        }
      },
      
      beforeUpdate: (confirmation) => {
        // Atualizar data de confirmação se status mudou para confirmed
        if (confirmation.changed('status') && confirmation.status === 'confirmed') {
          confirmation.confirmedAt = new Date();
        }
      }
    }
  });

  return DigitalConfirmation;
};
