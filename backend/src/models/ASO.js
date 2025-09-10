const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ASO = sequelize.define('ASO', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    identificador: {
      type: DataTypes.STRING(30),
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true,
        len: [10, 30]
      },
      comment: 'Identificador único do ASO (ex: ASO-2025-001-FUNC001)'
    },
    employeeId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Employees',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
      validate: {
        notEmpty: true,
        isUUID: 4
      },
      comment: 'ID do colaborador'
    },
    companyId: {
      type: DataTypes.UUID,
      allowNull: false,
      validate: {
        notEmpty: true,
        isUUID: 4
      },
      comment: 'ID da empresa (herdado do colaborador)'
    },
    unitId: {
      type: DataTypes.UUID,
      allowNull: true,
      validate: {
        isUUID: 4
      },
      comment: 'ID da unidade (herdado do colaborador)'
    },
    tipoASO: {
      type: DataTypes.ENUM('admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'),
      allowNull: false,
      validate: {
        notEmpty: true
      },
      comment: 'Tipo do ASO conforme NR-07'
    },
    dataRealizacao: {
      type: DataTypes.DATE,
      allowNull: false,
      validate: {
        notEmpty: true,
        isDate: true
      },
      comment: 'Data de realização dos exames médicos'
    },
    dataValidade: {
      type: DataTypes.DATE,
      allowNull: true,
      validate: {
        isDate: true,
        isAfterRealizacao(value) {
          if (value && this.dataRealizacao && new Date(value) <= new Date(this.dataRealizacao)) {
            throw new Error('Data de validade deve ser posterior à data de realização');
          }
        }
      },
      comment: 'Data de validade do ASO (calculada conforme periodicidade)'
    },
    medicoResponsavel: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [2, 255]
      },
      comment: 'Nome completo do médico responsável'
    },
    crmMedico: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [6, 20],
        is: /^CRM\/[A-Z]{2}\s?\d{4,6}$/i
      },
      comment: 'CRM do médico no formato CRM/UF NÚMERO'
    },
    clinicaLocal: {
      type: DataTypes.STRING(255),
      allowNull: true,
      validate: {
        len: [0, 255]
      },
      comment: 'Nome da clínica ou local onde foi realizado o exame'
    },
    resultadoGeral: {
      type: DataTypes.ENUM('apto', 'inapto', 'apto_com_restricoes'),
      allowNull: false,
      validate: {
        notEmpty: true
      },
      comment: 'Resultado geral do ASO'
    },
    restricoesMedicas: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Descrição das restrições médicas (quando aplicável)'
    },
    observacoesMedicas: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Observações médicas gerais'
    },
    proximoExame: {
      type: DataTypes.DATE,
      allowNull: true,
      validate: {
        isDate: true
      },
      comment: 'Data prevista para o próximo exame periódico'
    },
    status: {
      type: DataTypes.ENUM('ativo', 'vencendo', 'vencido', 'cancelado'),
      allowNull: false,
      defaultValue: 'ativo',
      comment: 'Status atual do ASO'
    },
    documentoPath: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: 'Caminho do arquivo PDF do ASO'
    },
    documentoNome: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: 'Nome original do arquivo PDF'
    },
    documentoTamanho: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Tamanho do arquivo em bytes'
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: true,
      comment: 'ID do usuário que criou o registro'
    }
  }, {
    tableName: 'ASOs',
    timestamps: true,
    indexes: [
      {
        fields: ['identificador'],
        unique: true
      },
      {
        fields: ['employeeId']
      },
      {
        fields: ['companyId']
      },
      {
        fields: ['unitId']
      },
      {
        fields: ['tipoASO']
      },
      {
        fields: ['dataRealizacao']
      },
      {
        fields: ['dataValidade']
      },
      {
        fields: ['status']
      },
      {
        fields: ['resultadoGeral']
      },
      {
        fields: ['proximoExame']
      },
      {
        name: 'aso_employee_tipo_data',
        fields: ['employeeId', 'tipoASO', 'dataRealizacao']
      }
    ],
    validate: {
      // Validação: ASO demissional não pode ter data de validade
      demissionalSemValidade() {
        if (this.tipoASO === 'demissional' && this.dataValidade) {
          throw new Error('ASO demissional não deve ter data de validade');
        }
      },
      // Validação: Restrições obrigatórias quando apto com restrições
      restricoesObrigatorias() {
        if (this.resultadoGeral === 'apto_com_restricoes' && !this.restricoesMedicas) {
          throw new Error('Restrições médicas são obrigatórias quando o resultado é "apto com restrições"');
        }
      }
    }
  });

  return ASO;
};
