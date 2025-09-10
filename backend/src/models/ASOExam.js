const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ASOExam = sequelize.define('ASOExam', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    asoId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'ASOs',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
      validate: {
        notEmpty: true
      },
      comment: 'ID do ASO'
    },
    examTypeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'ExamTypes',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
      validate: {
        notEmpty: true
      },
      comment: 'ID do tipo de exame'
    },
    resultado: {
      type: DataTypes.ENUM('normal', 'alterado', 'nao_realizado'),
      allowNull: false,
      validate: {
        notEmpty: true
      },
      comment: 'Resultado específico do exame'
    },
    valorReferencia: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'Valor de referência ou resultado numérico'
    },
    observacoes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Observações específicas do exame'
    },
    dataRealizacao: {
      type: DataTypes.DATE,
      allowNull: true,
      validate: {
        isDate: true
      },
      comment: 'Data específica de realização do exame (se diferente do ASO)'
    },
    laboratorio: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: 'Nome do laboratório ou local onde foi realizado'
    },
    metodologia: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: 'Metodologia utilizada no exame'
    },
    interpretacao: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Interpretação médica do resultado'
    },
    recomendacoes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Recomendações específicas baseadas no resultado'
    },
    obrigatorio: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Se o exame era obrigatório para este ASO'
    },
    motivoNaoRealizacao: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Motivo pelo qual o exame não foi realizado (quando aplicável)'
    }
  }, {
    tableName: 'ASOExams',
    timestamps: true,
    indexes: [
      {
        fields: ['asoId']
      },
      {
        fields: ['examTypeId']
      },
      {
        fields: ['resultado']
      },
      {
        fields: ['dataRealizacao']
      },
      {
        name: 'aso_exam_unique',
        fields: ['asoId', 'examTypeId'],
        unique: true
      }
    ],
    validate: {
      // Validação: Motivo obrigatório quando exame não realizado
      motivoObrigatorio() {
        if (this.resultado === 'nao_realizado' && !this.motivoNaoRealizacao) {
          throw new Error('Motivo é obrigatório quando o exame não foi realizado');
        }
      },
      // Validação: Valor de referência obrigatório para exames normais/alterados
      valorObrigatorio() {
        if ((this.resultado === 'normal' || this.resultado === 'alterado') && !this.valorReferencia && this.obrigatorio) {
          // Para exames obrigatórios, valor de referência é importante
          console.warn(`Exame ${this.examTypeId} sem valor de referência`);
        }
      }
    }
  });

  return ASOExam;
};
