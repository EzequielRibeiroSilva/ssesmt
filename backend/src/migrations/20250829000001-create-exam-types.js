'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('ExamTypes', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      nome: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: 'Nome do tipo de exame (ex: Audiometria, Espirometria)'
      },
      descricao: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Descrição detalhada do exame'
      },
      categoria: {
        type: Sequelize.ENUM('clinico', 'laboratorial', 'complementar', 'psicologico'),
        allowNull: false,
        defaultValue: 'clinico',
        comment: 'Categoria do exame'
      },
      obrigatorio: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Se o exame é obrigatório por lei'
      },
      periodicidadePadrao: {
        type: Sequelize.ENUM('anual', 'semestral', 'bienal', 'conforme_risco'),
        allowNull: false,
        defaultValue: 'anual',
        comment: 'Periodicidade padrão do exame'
      },
      tiposASOAplicaveis: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
        comment: 'Tipos de ASO onde este exame se aplica'
      },
      ativo: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Se o tipo de exame está ativo no sistema'
      },
      customizado: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Se foi criado pelo usuário (customizado) ou é padrão do sistema'
      },
      companyId: {
        type: Sequelize.UUID,
        allowNull: true,
        comment: 'ID da empresa (null para exames padrão do sistema)'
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
    await queryInterface.addIndex('ExamTypes', ['nome']);
    await queryInterface.addIndex('ExamTypes', ['categoria']);
    await queryInterface.addIndex('ExamTypes', ['ativo']);
    await queryInterface.addIndex('ExamTypes', ['customizado']);
    await queryInterface.addIndex('ExamTypes', ['companyId']);
    await queryInterface.addIndex('ExamTypes', ['companyId', 'nome'], {
      unique: true,
      name: 'exam_type_company_nome_unique'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('ExamTypes');
  }
};
