const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const TrainingAlert = sequelize.define('TrainingAlert', {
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
      comment: 'ID do colaborador relacionado ao alerta'
    },
    TrainingDeliveryId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'TrainingDeliveries',
        key: 'id'
      },
      comment: 'ID da realização de treinamento relacionada'
    },
    // Dados do alerta
    type: {
      type: DataTypes.ENUM('renewal', 'expired'),
      allowNull: false,
      comment: 'Tipo do alerta: renovação ou vencido'
    },
    dueDate: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: 'Data de vencimento do treinamento'
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: 'Mensagem do alerta'
    },
    // Status e controle
    status: {
      type: DataTypes.ENUM('pending', 'resolved'),
      allowNull: false,
      defaultValue: 'pending',
      comment: 'Status do alerta'
    },
    resolvedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Data de resolução do alerta'
    },
    resolvedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'Users',
        key: 'id'
      },
      comment: 'Usuário que resolveu o alerta'
    },
    // Prioridade e urgência
    priority: {
      type: DataTypes.ENUM('low', 'medium', 'high', 'critical'),
      allowNull: false,
      defaultValue: 'medium',
      comment: 'Prioridade do alerta'
    },
    daysUntilDue: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Dias até o vencimento (negativo se vencido)'
    }
  }, {
    timestamps: true,
    indexes: [
      {
        fields: ['EmployeeId']
      },
      {
        fields: ['TrainingDeliveryId']
      },
      {
        fields: ['type']
      },
      {
        fields: ['dueDate']
      },
      {
        fields: ['status']
      },
      {
        fields: ['priority']
      },
      {
        name: 'training_alert_status_due_idx',
        fields: ['status', 'dueDate']
      },
      {
        name: 'training_alert_employee_status_idx',
        fields: ['EmployeeId', 'status']
      }
    ]
  });

  return TrainingAlert;
};
