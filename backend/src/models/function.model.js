const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Function = sequelize.define('Function', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: {
          msg: 'Nome da função é obrigatório'
        },
        len: {
          args: [2, 100],
          msg: 'Nome deve ter entre 2 e 100 caracteres'
        }
      },
      comment: 'Nome da função (ex: Soldador, Eletricista)'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: {
        len: {
          args: [0, 1000],
          msg: 'Descrição deve ter no máximo 1000 caracteres'
        }
      },
      comment: 'Descrição detalhada da função'
    },
    riskLevel: {
      type: DataTypes.ENUM('baixo', 'médio', 'alto'),
      allowNull: true,
      defaultValue: null,
      validate: {
        isIn: {
          args: [['baixo', 'médio', 'alto']],
          msg: 'Nível de risco deve ser: baixo, médio ou alto'
        }
      },
      comment: 'Nível de risco da função (opcional)'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Indica se a função está ativa'
    },
    companyId: {
      type: DataTypes.UUID,
      allowNull: false,
      validate: {
        notEmpty: {
          msg: 'ID da empresa é obrigatório'
        },
        isUUID: {
          args: 4,
          msg: 'ID da empresa deve ser um UUID válido'
        }
      },
      comment: 'ID da empresa proprietária da função'
    },
    sectorId: {
      type: DataTypes.UUID,
      allowNull: true, // Opcional - função pode não estar vinculada a setor específico
      validate: {
        isUUID: {
          args: 4,
          msg: 'ID do setor deve ser um UUID válido'
        }
      },
      comment: 'ID do setor ao qual a função pertence'
    }
  }, {
    timestamps: true,
    indexes: [
      {
        fields: ['companyId'],
        name: 'idx_functions_company_id'
      },
      {
        fields: ['isActive'],
        name: 'idx_functions_is_active'
      },
      {
        fields: ['riskLevel'],
        name: 'idx_functions_risk_level'
      },
      {
        fields: ['name', 'companyId'],
        unique: true,
        name: 'idx_functions_name_company'
      }
    ],
    validate: {
      // Validação customizada para nome único por empresa
      async uniqueNamePerCompany() {
        if (this.name && this.companyId) {
          const existing = await Function.findOne({
            where: {
              name: this.name,
              companyId: this.companyId,
              id: { [sequelize.Sequelize.Op.ne]: this.id || null }
            }
          });
          
          if (existing) {
            throw new Error('Já existe uma função com este nome nesta empresa');
          }
        }
      }
    }
  });

  // Associações são definidas no index.js para evitar duplicação

  // Métodos de instância
  Function.prototype.toSafeJSON = function() {
    const values = { ...this.dataValues };
    return values;
  };

  // Métodos estáticos
  Function.findByCompany = async function(companyId, options = {}) {
    return this.findAll({
      where: {
        companyId,
        isActive: true,
        ...options.where
      },
      include: options.include || [],
      order: options.order || [['name', 'ASC']]
    });
  };

  Function.findWithEquipments = async function(functionId) {
    return this.findByPk(functionId, {
      include: [
        {
          model: sequelize.models.Equipment,
          as: 'equipments',
          through: {
            attributes: ['mandatory', 'priority', 'notes']
          }
        },
        {
          model: sequelize.models.Company,
          as: 'company',
          attributes: ['id', 'name']
        }
      ]
    });
  };

  Function.getEquipmentsByFunction = async function(functionId) {
    const functionRecord = await this.findByPk(functionId, {
      include: [
        {
          model: sequelize.models.FunctionEquipment,
          as: 'functionEquipments',
          include: [
            {
              model: sequelize.models.Equipment,
              as: 'equipment'
            }
          ],
          order: [['priority', 'ASC'], ['mandatory', 'DESC']]
        }
      ]
    });

    return functionRecord?.functionEquipments || [];
  };

  return Function;
};
