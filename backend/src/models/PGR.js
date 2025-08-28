const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PGR = sequelize.define('PGR', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  identificador: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: true,
      len: [8, 20]
    },
    comment: 'Identificador único do PGR (ex: PGR-2025-001)'
  },
  companyId: {
    type: DataTypes.UUID,
    allowNull: false,
    validate: {
      notEmpty: true,
      isUUID: 4
    }
  },
  unitId: {
    type: DataTypes.UUID,
    allowNull: true, // Permitir null para compatibilidade com PGRs antigos
    validate: {
      isUUID: 4
    },
    comment: 'ID da unidade específica (filial) do PGR'
  },

  dataElaboracao: {
    type: DataTypes.DATE,
    allowNull: false,
    validate: {
      isDate: true,
      notEmpty: true
    }
  },
  dataValidade: {
    type: DataTypes.DATE,
    allowNull: false,
    validate: {
      isDate: true,
      notEmpty: true,
      isAfter: function(value) {
        if (new Date(value) <= this.dataElaboracao) {
          throw new Error('Data de validade deve ser posterior à data de elaboração');
        }
      }
    }
  },
  responsavelTecnico: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [2, 100]
    }
  },
  cargoResponsavel: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [2, 100]
    }
  },
  documentoPath: {
    type: DataTypes.STRING,
    allowNull: true
  },
  documentoNome: {
    type: DataTypes.STRING,
    allowNull: true
  },
  observacoes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  dataProximaRevisao: {
    type: DataTypes.DATE,
    allowNull: true,
    validate: {
      isDate: true
    }
  },
  status: {
    type: DataTypes.ENUM('ativo', 'vencendo', 'vencido'),
    allowNull: false,
    defaultValue: 'ativo'
  },
  totalExpostos: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0
    },
    comment: 'Total de colaboradores expostos aos riscos do PGR'
  }
}, {
  tableName: 'PGRs',
  timestamps: true,
  indexes: [
    {
      fields: ['identificador'],
      unique: true
    },
    {
      fields: ['companyId']
    },
    {
      fields: ['status']
    },
    {
      fields: ['dataValidade']
    },
    {
      fields: ['dataElaboracao']
    }
  ],
  hooks: {
    beforeSave: (pgr) => {
      // Calcular status automaticamente baseado na data de validade
      const hoje = new Date();
      const dataValidade = new Date(pgr.dataValidade);
      const diasParaVencer = Math.ceil((dataValidade - hoje) / (1000 * 60 * 60 * 24));
      
      if (diasParaVencer < 0) {
        pgr.status = 'vencido';
      } else if (diasParaVencer <= 30) {
        pgr.status = 'vencendo';
      } else {
        pgr.status = 'ativo';
      }
    }
  }
});

  return PGR;
};
