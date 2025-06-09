const { DataTypes } = require('sequelize');
const encryptionMiddleware = require('../middleware/encryptionMiddleware');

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
      allowNull: false,
      defaultValue: 'médio',
      validate: {
        isIn: {
          args: [['baixo', 'médio', 'alto']],
          msg: 'Nível de risco deve ser: baixo, médio ou alto'
        }
      },
      comment: 'Nível de risco da função'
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
    // CAMPOS DE CRIPTOGRAFIA AVANÇADA
    name_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Nome criptografado com novo sistema'
    },
    description_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Descrição criptografada com novo sistema'
    },
    encryption_key_version: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 1,
      comment: 'Versão da chave de criptografia utilizada'
    },
    encryption_enabled: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: false,
      comment: 'Indica se os dados estão criptografados'
    },
    last_encryption_update: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Data da última atualização de criptografia'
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

  // Definir associações
  Function.associate = (models) => {
    // Função pertence a uma empresa
    Function.belongsTo(models.Company, {
      foreignKey: 'companyId',
      as: 'company',
      onDelete: 'CASCADE'
    });

    // Função tem muitos colaboradores
    Function.hasMany(models.Employee, {
      foreignKey: 'functionId',
      as: 'employees',
      onDelete: 'SET NULL'
    });

    // Relacionamento N:N com Equipment através de FunctionEquipment
    Function.belongsToMany(models.Equipment, {
      through: 'FunctionEquipment',
      foreignKey: 'functionId',
      otherKey: 'equipmentId',
      as: 'equipments'
    });

    // Acesso direto à tabela de relacionamento
    Function.hasMany(models.FunctionEquipment, {
      foreignKey: 'functionId',
      as: 'functionEquipments'
    });
  };

  // Métodos de instância
  Function.prototype.toSafeJSON = function() {
    const values = { ...this.dataValues };
    
    // Remover campos sensíveis se necessário
    delete values.name_encrypted;
    delete values.description_encrypted;
    delete values.encryption_key_version;
    delete values.encryption_enabled;
    delete values.last_encryption_update;
    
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

  // Aplicar hooks de criptografia avançada
  encryptionMiddleware.applyHooks(Function, 'Function');

  return Function;
};
