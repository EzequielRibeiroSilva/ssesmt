'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Criar tabela Trainings
    await queryInterface.createTable('Trainings', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true
      },
      name: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: 'Nome do treinamento'
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Descrição detalhada do treinamento'
      },
      category: {
        type: Sequelize.ENUM('EPI', 'SEGURANCA', 'SAUDE', 'AMBIENTAL', 'OPERACIONAL', 'OUTROS'),
        allowNull: false,
        defaultValue: 'EPI',
        comment: 'Categoria do treinamento'
      },
      defaultValidityMonths: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 12,
        comment: 'Validade padrão em meses'
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Se o treinamento está ativo'
      },
      CompanyId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Companies',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'ID da empresa proprietária'
      },
      requiresCertificate: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Se requer certificado'
      },
      requiresSignature: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Se requer assinatura'
      },
      normativeReference: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Referência normativa'
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // 2. Criar índices para Trainings
    await queryInterface.addIndex('Trainings', ['CompanyId']);
    await queryInterface.addIndex('Trainings', ['category']);
    await queryInterface.addIndex('Trainings', ['isActive']);
    await queryInterface.addIndex('Trainings', ['CompanyId', 'isActive'], {
      name: 'training_company_active_idx'
    });
  },

  async down(queryInterface, Sequelize) {
    // Remover tabela Trainings
    await queryInterface.dropTable('Trainings');
  }
};
