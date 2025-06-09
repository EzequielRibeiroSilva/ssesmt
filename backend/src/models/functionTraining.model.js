const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const FunctionTraining = sequelize.define('FunctionTraining', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    // Relacionamentos
    functionId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Functions',
        key: 'id'
      },
      comment: 'ID da função'
    },
    trainingId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Trainings',
        key: 'id'
      },
      comment: 'ID do treinamento'
    },
    // Configurações específicas
    mandatory: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Se o treinamento é obrigatório para esta função'
    },
    priority: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      comment: 'Prioridade do treinamento (1 = mais importante)'
    },
    validityOverride: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Validade específica em meses para esta função (sobrescreve padrão)'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Observações específicas sobre o treinamento para esta função'
    },
    // Controle de ativação
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Se a associação está ativa'
    }
  }, {
    timestamps: true,
    indexes: [
      {
        fields: ['functionId']
      },
      {
        fields: ['trainingId']
      },
      {
        fields: ['mandatory']
      },
      {
        fields: ['priority']
      },
      {
        fields: ['isActive']
      },
      {
        unique: true,
        fields: ['functionId', 'trainingId'],
        name: 'function_training_unique_idx'
      },
      {
        name: 'function_training_active_priority_idx',
        fields: ['functionId', 'isActive', 'priority']
      }
    ]
  });

  // Métodos estáticos úteis
  FunctionTraining.findByFunction = async function(functionId, options = {}) {
    return this.findAll({
      where: {
        functionId,
        isActive: true,
        ...options.where
      },
      include: options.include || [
        {
          model: sequelize.models.Training,
          as: 'training',
          attributes: ['id', 'name', 'category', 'defaultValidityMonths']
        }
      ],
      order: options.order || [['priority', 'ASC'], ['mandatory', 'DESC']]
    });
  };

  FunctionTraining.findByTraining = async function(trainingId, options = {}) {
    return this.findAll({
      where: {
        trainingId,
        isActive: true,
        ...options.where
      },
      include: options.include || [
        {
          model: sequelize.models.Function,
          as: 'function',
          attributes: ['id', 'name', 'riskLevel']
        }
      ],
      order: options.order || [['priority', 'ASC']]
    });
  };

  return FunctionTraining;
};
