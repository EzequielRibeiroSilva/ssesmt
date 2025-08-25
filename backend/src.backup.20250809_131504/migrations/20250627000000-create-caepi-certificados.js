'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('caepi_certificados', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      numero_ca: {
        type: Sequelize.STRING(20),
        allowNull: false,
        unique: true,
        comment: 'Número do Certificado de Aprovação'
      },
      descricao: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Descrição do equipamento'
      },
      fabricante: {
        type: Sequelize.STRING(500),
        allowNull: true,
        comment: 'Nome do fabricante'
      },
      validade: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data de validade do certificado'
      },
      situacao: {
        type: Sequelize.STRING(50),
        allowNull: true,
        comment: 'Situação do certificado (ativo, vencido, cancelado, etc.)'
      },
      norma: {
        type: Sequelize.STRING(200),
        allowNull: true,
        comment: 'Norma técnica aplicável'
      },
      data_atualizacao: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
        comment: 'Data da última atualização dos dados'
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      }
    });

    // Criar índices para otimizar consultas
    await queryInterface.addIndex('caepi_certificados', ['numero_ca'], {
      name: 'idx_caepi_numero_ca'
    });

    await queryInterface.addIndex('caepi_certificados', ['situacao'], {
      name: 'idx_caepi_situacao'
    });

    await queryInterface.addIndex('caepi_certificados', ['validade'], {
      name: 'idx_caepi_validade'
    });

    await queryInterface.addIndex('caepi_certificados', ['data_atualizacao'], {
      name: 'idx_caepi_data_atualizacao'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('caepi_certificados');
  }
};
