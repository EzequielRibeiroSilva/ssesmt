'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('Equipment', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      ca: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: 'Certificado de Aprovação do EPI'
      },
      description: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: 'Descrição do equipamento de proteção individual'
      },
      protectionType: {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: 'Não especificado',
        comment: 'Tipo de proteção oferecida pelo EPI (ex: Proteção da cabeça, Proteção auditiva, etc.)'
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

    // Adicionar índice único para o C.A.
    await queryInterface.addIndex('Equipment', ['ca'], {
      unique: true,
      name: 'equipment_ca_unique'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('Equipment');
  }
};
