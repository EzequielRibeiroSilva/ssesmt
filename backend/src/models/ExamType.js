const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ExamType = sequelize.define('ExamType', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nome: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [2, 100]
      },
      comment: 'Nome do tipo de exame (ex: Audiometria, Espirometria)'
    },
    descricao: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Descrição detalhada do exame'
    },
    categoria: {
      type: DataTypes.ENUM('clinico', 'laboratorial', 'complementar', 'psicologico'),
      allowNull: false,
      defaultValue: 'clinico',
      comment: 'Categoria do exame'
    },
    obrigatorio: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Se o exame é obrigatório por lei'
    },
    periodicidadePadrao: {
      type: DataTypes.ENUM('anual', 'semestral', 'bienal', 'conforme_risco'),
      allowNull: false,
      defaultValue: 'anual',
      comment: 'Periodicidade padrão do exame'
    },
    tiposASOAplicaveis: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      allowNull: false,
      defaultValue: ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
      comment: 'Tipos de ASO onde este exame se aplica'
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Se o tipo de exame está ativo no sistema'
    },
    customizado: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Se foi criado pelo usuário (customizado) ou é padrão do sistema'
    },
    companyId: {
      type: DataTypes.UUID,
      allowNull: true,
      validate: {
        isUUID: 4
      },
      comment: 'ID da empresa (null para exames padrão do sistema)'
    }
  }, {
    tableName: 'ExamTypes',
    timestamps: true,
    indexes: [
      {
        fields: ['nome']
      },
      {
        fields: ['categoria']
      },
      {
        fields: ['ativo']
      },
      {
        fields: ['customizado']
      },
      {
        fields: ['companyId']
      },
      {
        name: 'exam_type_company_nome_unique',
        fields: ['companyId', 'nome'],
        unique: true
      }
    ],
    validate: {
      // Validação: exames customizados devem ter companyId
      customizadoDeveSerDaEmpresa() {
        if (this.customizado && !this.companyId) {
          throw new Error('Exames customizados devem estar associados a uma empresa');
        }
      },
      // Validação: exames padrão não devem ter companyId
      padraoNaoDeveSerDaEmpresa() {
        if (!this.customizado && this.companyId) {
          throw new Error('Exames padrão não devem estar associados a uma empresa');
        }
      }
    }
  });

  return ExamType;
};
