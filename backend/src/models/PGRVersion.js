const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PGRVersion = sequelize.define('PGRVersion', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    pgrId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'PGRs',
        key: 'id'
      }
    },
    version: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    },
    identificador: {
      type: DataTypes.STRING,
      allowNull: false
    },
    dataElaboracao: {
      type: DataTypes.DATE,
      allowNull: false
    },
    dataValidade: {
      type: DataTypes.DATE,
      allowNull: false
    },
    responsavelTecnico: {
      type: DataTypes.STRING,
      allowNull: false
    },
    cargoResponsavel: {
      type: DataTypes.STRING,
      allowNull: false
    },
    observacoes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    dataProximaRevisao: {
      type: DataTypes.DATE,
      allowNull: true
    },
    totalExpostos: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    documentoPath: {
      type: DataTypes.STRING,
      allowNull: true
    },
    documentoNome: {
      type: DataTypes.STRING,
      allowNull: true
    },
    companyId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Companies',
        key: 'id'
      }
    },
    changedBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id'
      }
    },
    changeReason: {
      type: DataTypes.STRING,
      allowNull: true
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: false // Apenas a versão atual é ativa
    }
  }, {
    tableName: 'pgr_versions',
    timestamps: true,
    indexes: [
      {
        fields: ['pgrId', 'version']
      },
      {
        fields: ['companyId']
      },
      {
        fields: ['isActive']
      }
    ]
  });

  PGRVersion.associate = (models) => {
    // Relacionamento com PGR principal
    PGRVersion.belongsTo(models.PGR, {
      foreignKey: 'pgrId',
      as: 'pgr'
    });

    // Relacionamento com Company
    PGRVersion.belongsTo(models.Company, {
      foreignKey: 'companyId',
      as: 'company'
    });

    // Relacionamento com User (quem fez a alteração)
    PGRVersion.belongsTo(models.User, {
      foreignKey: 'changedBy',
      as: 'user'
    });
  };

  return PGRVersion;
};
