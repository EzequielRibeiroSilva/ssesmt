'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Adicionar campos de perfil à tabela Users
    await queryInterface.addColumn('Users', 'name', {
      type: Sequelize.STRING,
      allowNull: true,
      comment: 'Nome completo do usuário'
    });

    await queryInterface.addColumn('Users', 'phone', {
      type: Sequelize.STRING,
      allowNull: true,
      comment: 'Telefone de contato do usuário'
    });

    await queryInterface.addColumn('Users', 'address', {
      type: Sequelize.TEXT,
      allowNull: true,
      comment: 'Endereço completo do usuário'
    });

    await queryInterface.addColumn('Users', 'avatar', {
      type: Sequelize.STRING,
      allowNull: true,
      comment: 'URL ou caminho da foto de perfil do usuário'
    });

    console.log('✅ Campos de perfil adicionados à tabela Users');
  },

  down: async (queryInterface, Sequelize) => {
    // Remover campos de perfil
    await queryInterface.removeColumn('Users', 'name');
    await queryInterface.removeColumn('Users', 'phone');
    await queryInterface.removeColumn('Users', 'address');
    await queryInterface.removeColumn('Users', 'avatar');
  }
};
