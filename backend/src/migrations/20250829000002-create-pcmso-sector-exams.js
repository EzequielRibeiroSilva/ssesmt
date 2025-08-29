'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('PCMSOSectorExams', {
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
      sectorId: {
        type: Sequelize.UUID,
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
        comment: 'Periodicidade específica para este setor'
      },
      obrigatorio: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Se o exame é obrigatório para este setor'
      },
      tiposASO: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
        comment: 'Tipos de ASO onde este exame se aplica para este setor'
      },
      observacoes: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Observações específicas para este exame neste setor'
      },
      ativo: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Se este exame está ativo para este setor'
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
    await queryInterface.addIndex('PCMSOSectorExams', ['pcmsoId']);
    await queryInterface.addIndex('PCMSOSectorExams', ['sectorId']);
    await queryInterface.addIndex('PCMSOSectorExams', ['examTypeId']);
    await queryInterface.addIndex('PCMSOSectorExams', ['ativo']);
    await queryInterface.addIndex('PCMSOSectorExams', ['pcmsoId', 'sectorId', 'examTypeId'], {
      unique: true,
      name: 'pcmso_sector_exam_unique'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('PCMSOSectorExams');
  }
};
