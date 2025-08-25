'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      // Alterar campos de User para TEXT (para armazenar dados criptografados)
      await queryInterface.changeColumn('Users', 'name', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Nome completo do usuário (criptografado)'
      }, { transaction });

      await queryInterface.changeColumn('Users', 'phone', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Telefone de contato do usuário (criptografado)'
      }, { transaction });

      await queryInterface.changeColumn('Users', 'address', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Endereço completo do usuário (criptografado)'
      }, { transaction });

      // Alterar campos de Employee para TEXT
      await queryInterface.changeColumn('Employees', 'name', {
        type: Sequelize.TEXT,
        allowNull: false,
        comment: 'Nome do colaborador (criptografado)'
      }, { transaction });

      // Alterar campos de Company para TEXT
      await queryInterface.changeColumn('Companies', 'name', {
        type: Sequelize.TEXT,
        allowNull: false,
        comment: 'Nome da empresa (criptografado)'
      }, { transaction });

      // Alterar campos de Unit para TEXT
      await queryInterface.changeColumn('Units', 'name', {
        type: Sequelize.TEXT,
        allowNull: false,
        comment: 'Nome da unidade (criptografado)'
      }, { transaction });

      await queryInterface.changeColumn('Units', 'phone', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Telefone da unidade (criptografado)'
      }, { transaction });

      await queryInterface.changeColumn('Units', 'address', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Endereço completo da unidade (criptografado)'
      }, { transaction });

      await transaction.commit();
      console.log('✅ Migração de criptografia aplicada com sucesso');
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro na migração de criptografia:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      // Reverter campos de User para STRING
      await queryInterface.changeColumn('Users', 'name', {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Nome completo do usuário'
      }, { transaction });

      await queryInterface.changeColumn('Users', 'phone', {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Telefone de contato do usuário'
      }, { transaction });

      await queryInterface.changeColumn('Users', 'address', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Endereço completo do usuário'
      }, { transaction });

      // Reverter campos de Employee
      await queryInterface.changeColumn('Employees', 'name', {
        type: Sequelize.STRING,
        allowNull: false
      }, { transaction });

      // Reverter campos de Company
      await queryInterface.changeColumn('Companies', 'name', {
        type: Sequelize.STRING,
        allowNull: false
      }, { transaction });

      // Reverter campos de Unit
      await queryInterface.changeColumn('Units', 'name', {
        type: Sequelize.STRING,
        allowNull: false,
        comment: 'Nome da unidade (ex: Loja Centro, Filial Norte)'
      }, { transaction });

      await queryInterface.changeColumn('Units', 'phone', {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Telefone da unidade'
      }, { transaction });

      await transaction.commit();
      console.log('✅ Rollback da migração de criptografia aplicado com sucesso');
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro no rollback da migração de criptografia:', error);
      throw error;
    }
  }
};
