const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PCMSOSectorExam = sequelize.define('PCMSOSectorExam', {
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
    sectorId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Sectors',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
      comment: 'ID do setor'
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
      comment: 'Periodicidade específica para este setor'
    },
    obrigatorio: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Se o exame é obrigatório para este setor'
    },
    tiposASOAplicaveis: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      allowNull: false,
      defaultValue: ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
      comment: 'Tipos de ASO onde este exame se aplica para este setor'
    },
    observacoes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Observações específicas para este exame neste setor'
    }
  }, {
    tableName: 'PCMSOSectorExams',
    timestamps: true,
    indexes: [
      {
        fields: ['pcmsoId']
      },
      {
        fields: ['sectorId']
      },
      {
        fields: ['examTypeId']
      },
      {
        name: 'pcmso_sector_exam_unique',
        fields: ['pcmsoId', 'sectorId', 'examTypeId'],
        unique: true
      }
    ]
  });

  return PCMSOSectorExam;
};
