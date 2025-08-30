const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PCMSOFunctionExam = sequelize.define('PCMSOFunctionExam', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    pcmsoId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'PCMSOs',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
      comment: 'ID do PCMSO'
    },
    functionId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Functions',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
      comment: 'ID da função'
    },
    examTypeId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'ExamTypes',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
      comment: 'ID do tipo de exame'
    },
    periodicidade: {
      type: DataTypes.ENUM('anual', 'semestral', 'bienal', 'conforme_risco'),
      allowNull: false,
      defaultValue: 'anual',
      comment: 'Periodicidade específica para esta função'
    },
    obrigatorio: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Se o exame é obrigatório para esta função'
    },
    tiposASOAplicaveis: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      allowNull: false,
      defaultValue: ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
      comment: 'Tipos de ASO onde este exame se aplica para esta função'
    },
    observacoes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Observações específicas para este exame nesta função'
    }
  }, {
    tableName: 'PCMSOFunctionExams',
    timestamps: true,
    indexes: [
      {
        fields: ['pcmsoId']
      },
      {
        fields: ['functionId']
      },
      {
        fields: ['examTypeId']
      },
      {
        name: 'pcmso_function_exam_unique',
        fields: ['pcmsoId', 'functionId', 'examTypeId'],
        unique: true
      }
    ]
  });

  return PCMSOFunctionExam;
};
