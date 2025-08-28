'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('PCMSOs', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      identificador: {
        type: Sequelize.STRING(20),
        allowNull: false,
        unique: true,
        comment: 'Identificador único do PCMSO (ex: PCMSO-2025-001)'
      },
      pgrId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'PGRs',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'ID do PGR ao qual este PCMSO está vinculado'
      },
      companyId: {
        type: Sequelize.UUID,
        allowNull: false,
        comment: 'ID da empresa (herdado do PGR)'
      },
      unitId: {
        type: Sequelize.UUID,
        allowNull: true,
        comment: 'ID da unidade específica (herdado do PGR)'
      },
      dataElaboracao: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'Data de elaboração do PCMSO'
      },
      dataValidade: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'Data de validade (normalmente herda do PGR)'
      },
      responsavelTecnico: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: 'Nome do responsável técnico pelo PCMSO'
      },
      cargoResponsavel: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: 'Cargo do responsável técnico'
      },
      crmResponsavel: {
        type: Sequelize.STRING(20),
        allowNull: true,
        comment: 'CRM do médico responsável (quando aplicável)'
      },
      documentoPath: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Caminho do arquivo PDF do PCMSO'
      },
      documentoNome: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Nome original do arquivo do PCMSO'
      },
      observacoes: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Observações gerais sobre o PCMSO'
      },
      dataProximaRevisao: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data prevista para próxima revisão'
      },
      status: {
        type: Sequelize.ENUM('ativo', 'vencendo', 'vencido'),
        allowNull: false,
        defaultValue: 'ativo',
        comment: 'Status atual do PCMSO'
      },
      totalColaboradores: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Total de colaboradores cobertos pelo PCMSO'
      },
      periodicidadeExames: {
        type: Sequelize.ENUM('anual', 'semestral', 'bienal'),
        allowNull: false,
        defaultValue: 'anual',
        comment: 'Periodicidade dos exames médicos'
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

    // Criar índices para otimização
    await queryInterface.addIndex('PCMSOs', ['identificador'], {
      unique: true,
      name: 'pcmso_identificador_unique'
    });

    await queryInterface.addIndex('PCMSOs', ['pgrId'], {
      unique: true,
      name: 'pcmso_pgr_id_unique'
    });

    await queryInterface.addIndex('PCMSOs', ['companyId'], {
      name: 'pcmso_company_id_index'
    });

    await queryInterface.addIndex('PCMSOs', ['status'], {
      name: 'pcmso_status_index'
    });

    await queryInterface.addIndex('PCMSOs', ['dataValidade'], {
      name: 'pcmso_data_validade_index'
    });

    await queryInterface.addIndex('PCMSOs', ['dataElaboracao'], {
      name: 'pcmso_data_elaboracao_index'
    });
  },

  down: async (queryInterface, Sequelize) => {
    // Remover índices primeiro
    await queryInterface.removeIndex('PCMSOs', 'pcmso_identificador_unique');
    await queryInterface.removeIndex('PCMSOs', 'pcmso_pgr_id_unique');
    await queryInterface.removeIndex('PCMSOs', 'pcmso_company_id_index');
    await queryInterface.removeIndex('PCMSOs', 'pcmso_status_index');
    await queryInterface.removeIndex('PCMSOs', 'pcmso_data_validade_index');
    await queryInterface.removeIndex('PCMSOs', 'pcmso_data_elaboracao_index');

    // Remover tabela
    await queryInterface.dropTable('PCMSOs');
  }
};
