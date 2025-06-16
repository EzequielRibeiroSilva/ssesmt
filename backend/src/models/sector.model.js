const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Sector = sequelize.define('Sector', {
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
          msg: 'Nome do setor é obrigatório'
        },
        len: {
          args: [2, 100],
          msg: 'Nome deve ter entre 2 e 100 caracteres'
        }
      },
      comment: 'Nome do setor (ex: Produção, Administrativo, Manutenção)'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: {
        len: {
          args: [0, 500],
          msg: 'Descrição deve ter no máximo 500 caracteres'
        }
      },
      comment: 'Descrição detalhada do setor'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Indica se o setor está ativo'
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
      comment: 'ID da empresa proprietária do setor'
    }
  }, {
    timestamps: true,
    indexes: [
      {
        fields: ['companyId'],
        name: 'idx_sectors_company_id'
      },
      {
        fields: ['isActive'],
        name: 'idx_sectors_is_active'
      },
      {
        fields: ['name', 'companyId'],
        unique: true,
        name: 'idx_sectors_name_company'
      }
    ],
    validate: {
      // Validação customizada para nome único por empresa
      async uniqueNamePerCompany() {
        if (this.name && this.companyId) {
          const existing = await Sector.findOne({
            where: {
              name: this.name,
              companyId: this.companyId,
              id: { [sequelize.Sequelize.Op.ne]: this.id || null }
            }
          });
          
          if (existing) {
            throw new Error('Já existe um setor com este nome nesta empresa');
          }
        }
      }
    }
  });

  // Definir associações
  Sector.associate = (models) => {
    // Setor pertence a uma empresa
    Sector.belongsTo(models.Company, {
      foreignKey: 'companyId',
      as: 'company',
      onDelete: 'CASCADE'
    });

    // Setor tem muitos colaboradores
    Sector.hasMany(models.Employee, {
      foreignKey: 'sectorId',
      as: 'employees',
      onDelete: 'SET NULL'
    });
  };

  // Métodos de instância
  Sector.prototype.toSafeJSON = function() {
    const values = { ...this.dataValues };
    return values;
  };

  // Métodos estáticos
  Sector.findByCompany = async function(companyId, options = {}) {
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

  return Sector;
};
