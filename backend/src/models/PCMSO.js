const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PCMSO = sequelize.define('PCMSO', {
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
      comment: 'Identificador único do PCMSO (ex: PCMSO-2025-001)'
    },
    pgrId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'PGRs',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
      validate: {
        notEmpty: true
      },
      comment: 'ID do PGR ao qual este PCMSO está vinculado'
    },
    companyId: {
      type: DataTypes.UUID,
      allowNull: false,
      validate: {
        notEmpty: true,
        isUUID: 4
      },
      comment: 'ID da empresa (herdado do PGR)'
    },
    unitId: {
      type: DataTypes.UUID,
      allowNull: true,
      validate: {
        isUUID: 4
      },
      comment: 'ID da unidade específica (herdado do PGR)'
    },
    dataElaboracao: {
      type: DataTypes.DATE,
      allowNull: false,
      validate: {
        isDate: true,
        notEmpty: true
      },
      comment: 'Data de elaboração do PCMSO'
    },
    dataValidade: {
      type: DataTypes.DATE,
      allowNull: false,
      validate: {
        isDate: true,
        notEmpty: true,
        isAfterOrEqual: function(value) {
          // Converter para strings de data para comparação mais confiável
          const dataValidade = new Date(value).toDateString();
          const dataElaboracao = new Date(this.dataElaboracao).toDateString();

          if (new Date(dataValidade) < new Date(dataElaboracao)) {
            throw new Error('Data de validade deve ser igual ou posterior à data de elaboração');
          }
        }
      },
      comment: 'Data de validade (normalmente herda do PGR)'
    },
    responsavelTecnico: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [2, 100]
      },
      comment: 'Nome do responsável técnico pelo PCMSO'
    },
    cargoResponsavel: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [2, 100]
      },
      comment: 'Cargo do responsável técnico'
    },
    crmResponsavel: {
      type: DataTypes.STRING(20),
      allowNull: true,
      validate: {
        len: [5, 20]
      },
      comment: 'CRM do médico responsável (quando aplicável)'
    },
    documentoPath: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Caminho do arquivo PDF do PCMSO'
    },
    documentoNome: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Nome original do arquivo do PCMSO'
    },
    observacoes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Observações gerais sobre o PCMSO'
    },
    dataProximaRevisao: {
      type: DataTypes.DATE,
      allowNull: true,
      validate: {
        isDateOrEmpty: function(value) {
          // Permitir valores vazios, null ou undefined
          if (value === null || value === undefined || value === '') {
            return true;
          }
          // Se tem valor, deve ser uma data válida
          if (isNaN(Date.parse(value))) {
            throw new Error('Data de próxima revisão deve ser uma data válida');
          }
        }
      },
      comment: 'Data prevista para próxima revisão'
    },
    status: {
      type: DataTypes.ENUM('ativo', 'vencendo', 'vencido'),
      allowNull: false,
      defaultValue: 'ativo',
      comment: 'Status atual do PCMSO'
    },
    totalColaboradores: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0
      },
      comment: 'Total de colaboradores cobertos pelo PCMSO'
    },
    periodicidadeExames: {
      type: DataTypes.ENUM('anual', 'semestral', 'bienal'),
      allowNull: false,
      defaultValue: 'anual',
      comment: 'Periodicidade dos exames médicos'
    }
  }, {
    tableName: 'PCMSOs',
    timestamps: true,
    indexes: [
      {
        fields: ['identificador'],
        unique: true
      },
      {
        fields: ['pgrId'],
        unique: true // Relacionamento 1:1 com PGR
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
      beforeSave: (pcmso) => {
        // Calcular status automaticamente baseado na data de validade
        const hoje = new Date();
        const dataValidade = new Date(pcmso.dataValidade);
        const diasParaVencer = Math.ceil((dataValidade - hoje) / (1000 * 60 * 60 * 24));
        
        if (diasParaVencer < 0) {
          pcmso.status = 'vencido';
        } else if (diasParaVencer <= 30) {
          pcmso.status = 'vencendo';
        } else {
          pcmso.status = 'ativo';
        }
      }
    }
  });

  return PCMSO;
};
