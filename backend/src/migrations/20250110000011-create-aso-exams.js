'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('ASOExams', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      asoId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'ASOs',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'ID do ASO'
      },
      examTypeId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'ExamTypes',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'ID do tipo de exame'
      },
      resultado: {
        type: Sequelize.ENUM('normal', 'alterado', 'nao_realizado'),
        allowNull: false,
        comment: 'Resultado específico do exame'
      },
      valorReferencia: {
        type: Sequelize.STRING(100),
        allowNull: true,
        comment: 'Valor de referência ou resultado numérico'
      },
      observacoes: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Observações específicas do exame'
      },
      dataRealizacao: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data específica de realização do exame (se diferente do ASO)'
      },
      laboratorio: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Nome do laboratório ou local onde foi realizado'
      },
      metodologia: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Metodologia utilizada no exame'
      },
      interpretacao: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Interpretação médica do resultado'
      },
      recomendacoes: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Recomendações específicas baseadas no resultado'
      },
      obrigatorio: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Se o exame era obrigatório para este ASO'
      },
      motivoNaoRealizacao: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Motivo pelo qual o exame não foi realizado (quando aplicável)'
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    // Criar índices
    await queryInterface.addIndex('ASOExams', ['asoId'], {
      name: 'aso_exams_aso_id_index'
    });

    await queryInterface.addIndex('ASOExams', ['examTypeId'], {
      name: 'aso_exams_exam_type_id_index'
    });

    await queryInterface.addIndex('ASOExams', ['resultado'], {
      name: 'aso_exams_resultado_index'
    });

    await queryInterface.addIndex('ASOExams', ['dataRealizacao'], {
      name: 'aso_exams_data_realizacao_index'
    });

    await queryInterface.addIndex('ASOExams', ['asoId', 'examTypeId'], {
      unique: true,
      name: 'aso_exams_aso_exam_unique'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('ASOExams');
  }
};
