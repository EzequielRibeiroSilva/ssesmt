const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const FunctionEquipment = sequelize.define('FunctionEquipment', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    functionId: {
      type: DataTypes.UUID,
      allowNull: false,
      validate: {
        notEmpty: {
          msg: 'ID da função é obrigatório'
        },
        isUUID: {
          args: 4,
          msg: 'ID da função deve ser um UUID válido'
        }
      },
      comment: 'ID da função'
    },
    equipmentId: {
      type: DataTypes.UUID,
      allowNull: false,
      validate: {
        notEmpty: {
          msg: 'ID do equipamento é obrigatório'
        },
        isUUID: {
          args: 4,
          msg: 'ID do equipamento deve ser um UUID válido'
        }
      },
      comment: 'ID do equipamento/EPI'
    },
    mandatory: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Indica se o EPI é obrigatório para esta função'
    },
    priority: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: {
          args: 1,
          msg: 'Prioridade deve ser no mínimo 1'
        },
        max: {
          args: 5,
          msg: 'Prioridade deve ser no máximo 5'
        }
      },
      comment: 'Prioridade do EPI (1=alta, 2=média, 3=baixa, etc.)'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: {
        len: {
          args: [0, 500],
          msg: 'Observações devem ter no máximo 500 caracteres'
        }
      },
      comment: 'Observações específicas sobre o uso do EPI nesta função'
    }
  }, {
    timestamps: true,
    indexes: [
      {
        fields: ['functionId'],
        name: 'idx_function_equipments_function_id'
      },
      {
        fields: ['equipmentId'],
        name: 'idx_function_equipments_equipment_id'
      },
      {
        fields: ['mandatory'],
        name: 'idx_function_equipments_mandatory'
      },
      {
        fields: ['priority'],
        name: 'idx_function_equipments_priority'
      },
      {
        fields: ['functionId', 'equipmentId'],
        unique: true,
        name: 'idx_function_equipments_unique'
      }
    ],
    validate: {
      // Validação customizada para evitar duplicatas
      async uniqueFunctionEquipment() {
        if (this.functionId && this.equipmentId) {
          const existing = await FunctionEquipment.findOne({
            where: {
              functionId: this.functionId,
              equipmentId: this.equipmentId,
              id: { [sequelize.Sequelize.Op.ne]: this.id || null }
            }
          });
          
          if (existing) {
            throw new Error('Este EPI já está vinculado a esta função');
          }
        }
      }
    }
  });

  // Definir associações
  FunctionEquipment.associate = (models) => {
    // Relacionamento com Function
    FunctionEquipment.belongsTo(models.Function, {
      foreignKey: 'functionId',
      as: 'function',
      onDelete: 'CASCADE'
    });

    // Relacionamento com Equipment
    FunctionEquipment.belongsTo(models.Equipment, {
      foreignKey: 'equipmentId',
      as: 'equipment',
      onDelete: 'CASCADE'
    });
  };

  // Métodos de instância
  FunctionEquipment.prototype.toSafeJSON = function() {
    const values = { ...this.dataValues };
    return values;
  };

  // Métodos estáticos
  FunctionEquipment.findByFunction = async function(functionId, options = {}) {
    return this.findAll({
      where: {
        functionId,
        ...options.where
      },
      include: options.include || [
        {
          model: sequelize.models.Equipment,
          as: 'equipment',
          attributes: ['id', 'ca', 'description', 'protectionType']
        }
      ],
      order: options.order || [['priority', 'ASC'], ['mandatory', 'DESC']]
    });
  };

  FunctionEquipment.findByEquipment = async function(equipmentId, options = {}) {
    return this.findAll({
      where: {
        equipmentId,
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

  FunctionEquipment.getMandatoryByFunction = async function(functionId) {
    return this.findAll({
      where: {
        functionId,
        mandatory: true
      },
      include: [
        {
          model: sequelize.models.Equipment,
          as: 'equipment',
          attributes: ['id', 'ca', 'description', 'protectionType']
        }
      ],
      order: [['priority', 'ASC']]
    });
  };

  FunctionEquipment.getOptionalByFunction = async function(functionId) {
    return this.findAll({
      where: {
        functionId,
        mandatory: false
      },
      include: [
        {
          model: sequelize.models.Equipment,
          as: 'equipment',
          attributes: ['id', 'ca', 'description', 'protectionType']
        }
      ],
      order: [['priority', 'ASC']]
    });
  };

  // Método para vincular EPI à função
  FunctionEquipment.linkEquipmentToFunction = async function(functionId, equipmentId, options = {}) {
    const {
      mandatory = true,
      priority = 1,
      notes = null
    } = options;

    return this.create({
      functionId,
      equipmentId,
      mandatory,
      priority,
      notes
    });
  };

  // Método para desvincular EPI da função
  FunctionEquipment.unlinkEquipmentFromFunction = async function(functionId, equipmentId) {
    return this.destroy({
      where: {
        functionId,
        equipmentId
      }
    });
  };

  // Método para atualizar configuração do EPI na função
  FunctionEquipment.updateEquipmentConfig = async function(functionId, equipmentId, updates) {
    return this.update(updates, {
      where: {
        functionId,
        equipmentId
      }
    });
  };

  return FunctionEquipment;
};
