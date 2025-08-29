'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('PCMSOFunctionExams', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      pcmsoId: {
        type: Sequelize.INTEGER,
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
        type: Sequelize.UUID,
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
      periodicidade: {
        type: Sequelize.ENUM('anual', 'semestral', 'bienal', 'conforme_risco'),
        allowNull: false,
        defaultValue: 'anual',
        comment: 'Periodicidade específica para esta função'
      },
      obrigatorio: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Se o exame é obrigatório para esta função'
      },
      tiposASO: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
        comment: 'Tipos de ASO onde este exame se aplica para esta função'
      },
      observacoes: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Observações específicas para este exame nesta função'
      },
      ativo: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Se este exame está ativo para esta função'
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
    await queryInterface.addIndex('PCMSOFunctionExams', ['pcmsoId']);
    await queryInterface.addIndex('PCMSOFunctionExams', ['functionId']);
    await queryInterface.addIndex('PCMSOFunctionExams', ['examTypeId']);
    await queryInterface.addIndex('PCMSOFunctionExams', ['ativo']);
    await queryInterface.addIndex('PCMSOFunctionExams', ['pcmsoId', 'functionId', 'examTypeId'], {
      unique: true,
      name: 'pcmso_function_exam_unique'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('PCMSOFunctionExams');
  }
};
