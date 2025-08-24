'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('PGRs', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      companyId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Companies',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      dataElaboracao: {
        type: Sequelize.DATE,
        allowNull: false
      },
      dataValidade: {
        type: Sequelize.DATE,
        allowNull: false
      },
      responsavelTecnico: {
        type: Sequelize.STRING,
        allowNull: false
      },
      cargoResponsavel: {
        type: Sequelize.STRING,
        allowNull: false
      },
      documentoPath: {
        type: Sequelize.STRING,
        allowNull: true
      },
      documentoNome: {
        type: Sequelize.STRING,
        allowNull: true
      },
      observacoes: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      dataProximaRevisao: {
        type: Sequelize.DATE,
        allowNull: true
      },
      status: {
        type: Sequelize.ENUM('ativo', 'vencendo', 'vencido'),
        allowNull: false,
        defaultValue: 'ativo'
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });

    // Adicionar índices para performance
    await queryInterface.addIndex('PGRs', ['companyId']);
    await queryInterface.addIndex('PGRs', ['status']);
    await queryInterface.addIndex('PGRs', ['dataValidade']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('PGRs');
  }
};
