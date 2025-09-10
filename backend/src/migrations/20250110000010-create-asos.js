'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('ASOs', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      identificador: {
        type: Sequelize.STRING(30),
        allowNull: false,
        unique: true,
        comment: 'Identificador único do ASO (ex: ASO-2025-001-FUNC001)'
      },
      employeeId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Employees',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'ID do colaborador'
      },
      companyId: {
        type: Sequelize.UUID,
        allowNull: false,
        comment: 'ID da empresa (herdado do colaborador)'
      },
      unitId: {
        type: Sequelize.UUID,
        allowNull: true,
        comment: 'ID da unidade (herdado do colaborador)'
      },
      tipoASO: {
        type: Sequelize.ENUM('admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'),
        allowNull: false,
        comment: 'Tipo do ASO conforme NR-07'
      },
      dataRealizacao: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'Data de realização dos exames médicos'
      },
      dataValidade: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data de validade do ASO (calculada conforme periodicidade)'
      },
      medicoResponsavel: {
        type: Sequelize.STRING(255),
        allowNull: false,
        comment: 'Nome completo do médico responsável'
      },
      crmMedico: {
        type: Sequelize.STRING(20),
        allowNull: false,
        comment: 'CRM do médico no formato CRM/UF NÚMERO'
      },
      clinicaLocal: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Nome da clínica ou local onde foi realizado o exame'
      },
      resultadoGeral: {
        type: Sequelize.ENUM('apto', 'inapto', 'apto_com_restricoes'),
        allowNull: false,
        comment: 'Resultado geral do ASO'
      },
      restricoesMedicas: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Descrição das restrições médicas (quando aplicável)'
      },
      observacoesMedicas: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Observações médicas gerais'
      },
      proximoExame: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data prevista para o próximo exame periódico'
      },
      status: {
        type: Sequelize.ENUM('ativo', 'vencendo', 'vencido', 'cancelado'),
        allowNull: false,
        defaultValue: 'ativo',
        comment: 'Status atual do ASO'
      },
      documentoPath: {
        type: Sequelize.STRING(500),
        allowNull: true,
        comment: 'Caminho do arquivo PDF do ASO'
      },
      documentoNome: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Nome original do arquivo PDF'
      },
      documentoTamanho: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Tamanho do arquivo em bytes'
      },
      createdBy: {
        type: Sequelize.UUID,
        allowNull: true,
        comment: 'ID do usuário que criou o registro'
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
    await queryInterface.addIndex('ASOs', ['identificador'], {
      unique: true,
      name: 'asos_identificador_unique'
    });

    await queryInterface.addIndex('ASOs', ['employeeId'], {
      name: 'asos_employee_id_index'
    });

    await queryInterface.addIndex('ASOs', ['companyId'], {
      name: 'asos_company_id_index'
    });

    await queryInterface.addIndex('ASOs', ['unitId'], {
      name: 'asos_unit_id_index'
    });

    await queryInterface.addIndex('ASOs', ['tipoASO'], {
      name: 'asos_tipo_aso_index'
    });

    await queryInterface.addIndex('ASOs', ['dataRealizacao'], {
      name: 'asos_data_realizacao_index'
    });

    await queryInterface.addIndex('ASOs', ['dataValidade'], {
      name: 'asos_data_validade_index'
    });

    await queryInterface.addIndex('ASOs', ['status'], {
      name: 'asos_status_index'
    });

    await queryInterface.addIndex('ASOs', ['resultadoGeral'], {
      name: 'asos_resultado_geral_index'
    });

    await queryInterface.addIndex('ASOs', ['proximoExame'], {
      name: 'asos_proximo_exame_index'
    });

    await queryInterface.addIndex('ASOs', ['employeeId', 'tipoASO', 'dataRealizacao'], {
      name: 'asos_employee_tipo_data_index'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('ASOs');
  }
};
