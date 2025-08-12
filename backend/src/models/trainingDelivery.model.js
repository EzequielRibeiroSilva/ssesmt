const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const TrainingDelivery = sequelize.define('TrainingDelivery', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    // Relacionamentos
    EmployeeId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Employees',
        key: 'id'
      },
      comment: 'ID do colaborador que realizou o treinamento'
    },
    TrainingId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Trainings',
        key: 'id'
      },
      comment: 'ID do tipo de treinamento realizado'
    },
    // Dados do treinamento
    trainingDate: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: 'Data de realização do treinamento'
    },
    instructorName: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Nome do instrutor responsável'
    },
    instructorEntity: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Empresa/Instituição do instrutor'
    },
    // Certificado e documentação
    certificateFile: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Caminho do arquivo do certificado'
    },
    certificateOriginalName: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Nome original do arquivo do certificado'
    },
    // Validade e controle
    validityMonths: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: 'Validade específica deste treinamento em meses'
    },
    expirationDate: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: 'Data de vencimento do treinamento'
    },
    nextTrainingDate: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Data sugerida para próximo treinamento'
    },
    // Assinatura e confirmação
    employeeSignature: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Assinatura digital do colaborador'
    },
    employeeConfirmation: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Confirmação do colaborador sobre participação'
    },
    confirmationDate: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Data da confirmação do colaborador'
    },
    // Status e controle
    status: {
      type: DataTypes.ENUM('ativo', 'vencido', 'cancelado', 'renovado'),
      allowNull: false,
      defaultValue: 'ativo',
      comment: 'Status atual do treinamento'
    },
    // Campos de renovação (estrutura existente)
    renewedByDeliveryId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'TrainingDeliveries',
        key: 'id'
      },
      comment: 'ID do treinamento que renovou este treinamento'
    },
    renewsDeliveryId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'TrainingDeliveries',
        key: 'id'
      },
      comment: 'ID do treinamento que este treinamento renova'
    },
    isRenewal: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Indica se este treinamento é uma renovação'
    },
    renewalNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Observações específicas sobre a renovação'
    },
    // Auditoria
    registeredBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id'
      },
      comment: 'Usuário que registrou o treinamento'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Observações adicionais sobre o treinamento'
    }
  }, {
    timestamps: true,
    indexes: [
      {
        fields: ['EmployeeId']
      },
      {
        fields: ['TrainingId']
      },
      {
        fields: ['trainingDate']
      },
      {
        fields: ['expirationDate']
      },
      {
        fields: ['status']
      },
      {
        name: 'training_delivery_employee_date_idx',
        fields: ['EmployeeId', 'trainingDate']
      },
      {
        name: 'training_delivery_status_expiration_idx',
        fields: ['status', 'expirationDate']
      },
      // Índices para renovação
      {
        fields: ['renewedByDeliveryId']
      },
      {
        fields: ['renewsDeliveryId']
      },
      {
        fields: ['isRenewal']
      },
      {
        name: 'training_delivery_employee_training_renewal_idx',
        fields: ['EmployeeId', 'TrainingId', 'isRenewal']
      }
    ]
  });

  return TrainingDelivery;
};
