'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔐 FASE 3 - Adicionando campos criptografados em Shadow Mode...');
      
      // ========================================
      // EMPLOYEES - Campos criptografados
      // ========================================
      console.log('👥 Adicionando campos criptografados para EMPLOYEES...');
      
      await queryInterface.addColumn('Employees', 'name_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Nome do colaborador criptografado (Shadow Mode)'
      }, { transaction });
      
      await queryInterface.addColumn('Employees', 'name_search_hash', {
        type: Sequelize.STRING(64),
        allowNull: true,
        comment: 'Hash SHA-256 para busca por nome'
      }, { transaction });
      
      await queryInterface.addColumn('Employees', 'cpf_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'CPF do colaborador criptografado (Shadow Mode)'
      }, { transaction });
      
      await queryInterface.addColumn('Employees', 'cpf_search_hash', {
        type: Sequelize.STRING(64),
        allowNull: true,
        comment: 'Hash SHA-256 para busca por CPF'
      }, { transaction });
      
      await queryInterface.addColumn('Employees', 'phone_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Telefone do colaborador criptografado (Shadow Mode)'
      }, { transaction });
      
      await queryInterface.addColumn('Employees', 'address_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Endereço do colaborador criptografado (Shadow Mode)'
      }, { transaction });
      
      await queryInterface.addColumn('Employees', 'email_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Email do colaborador criptografado (Shadow Mode)'
      }, { transaction });
      
      // ========================================
      // USERS - Campos criptografados
      // ========================================
      console.log('👤 Adicionando campos criptografados para USERS...');
      
      await queryInterface.addColumn('Users', 'name_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Nome do usuário criptografado (Shadow Mode)'
      }, { transaction });
      
      await queryInterface.addColumn('Users', 'name_search_hash', {
        type: Sequelize.STRING(64),
        allowNull: true,
        comment: 'Hash SHA-256 para busca por nome'
      }, { transaction });
      
      await queryInterface.addColumn('Users', 'phone_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Telefone do usuário criptografado (Shadow Mode)'
      }, { transaction });
      
      await queryInterface.addColumn('Users', 'address_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Endereço do usuário criptografado (Shadow Mode)'
      }, { transaction });
      
      // ========================================
      // COMPANIES - Campos criptografados
      // ========================================
      console.log('🏢 Adicionando campos criptografados para COMPANIES...');
      
      await queryInterface.addColumn('Companies', 'name_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Nome da empresa criptografado (Shadow Mode)'
      }, { transaction });
      
      await queryInterface.addColumn('Companies', 'name_search_hash', {
        type: Sequelize.STRING(64),
        allowNull: true,
        comment: 'Hash SHA-256 para busca por nome'
      }, { transaction });
      
      await queryInterface.addColumn('Companies', 'cnpj_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'CNPJ da empresa criptografado (Shadow Mode)'
      }, { transaction });
      
      await queryInterface.addColumn('Companies', 'cnpj_search_hash', {
        type: Sequelize.STRING(64),
        allowNull: true,
        comment: 'Hash SHA-256 para busca por CNPJ'
      }, { transaction });
      
      await queryInterface.addColumn('Companies', 'phone_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Telefone da empresa criptografado (Shadow Mode)'
      }, { transaction });
      
      await queryInterface.addColumn('Companies', 'address_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Endereço da empresa criptografado (Shadow Mode)'
      }, { transaction });
      
      await queryInterface.addColumn('Companies', 'email_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Email da empresa criptografado (Shadow Mode)'
      }, { transaction });
      
      // ========================================
      // UNITS - Campos criptografados
      // ========================================
      console.log('🏭 Adicionando campos criptografados para UNITS...');
      
      await queryInterface.addColumn('Units', 'name_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Nome da unidade criptografado (Shadow Mode)'
      }, { transaction });
      
      await queryInterface.addColumn('Units', 'name_search_hash', {
        type: Sequelize.STRING(64),
        allowNull: true,
        comment: 'Hash SHA-256 para busca por nome'
      }, { transaction });
      
      await queryInterface.addColumn('Units', 'cnpj_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'CNPJ da unidade criptografado (Shadow Mode)'
      }, { transaction });
      
      await queryInterface.addColumn('Units', 'cnpj_search_hash', {
        type: Sequelize.STRING(64),
        allowNull: true,
        comment: 'Hash SHA-256 para busca por CNPJ'
      }, { transaction });
      
      await queryInterface.addColumn('Units', 'phone_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Telefone da unidade criptografado (Shadow Mode)'
      }, { transaction });
      
      await queryInterface.addColumn('Units', 'address_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Endereço da unidade criptografado (Shadow Mode)'
      }, { transaction });
      
      await queryInterface.addColumn('Units', 'email_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Email da unidade criptografado (Shadow Mode)'
      }, { transaction });
      
      // ========================================
      // ÍNDICES PARA BUSCA EFICIENTE
      // ========================================
      console.log('📊 Criando índices para busca eficiente...');
      
      await queryInterface.addIndex('Employees', ['name_search_hash'], {
        name: 'idx_employees_name_search',
        transaction
      });
      
      await queryInterface.addIndex('Employees', ['cpf_search_hash'], {
        name: 'idx_employees_cpf_search',
        transaction
      });
      
      await queryInterface.addIndex('Companies', ['name_search_hash'], {
        name: 'idx_companies_name_search',
        transaction
      });
      
      await queryInterface.addIndex('Companies', ['cnpj_search_hash'], {
        name: 'idx_companies_cnpj_search',
        transaction
      });
      
      await queryInterface.addIndex('Units', ['name_search_hash'], {
        name: 'idx_units_name_search',
        transaction
      });
      
      await queryInterface.addIndex('Units', ['cnpj_search_hash'], {
        name: 'idx_units_cnpj_search',
        transaction
      });
      
      await transaction.commit();
      console.log('✅ Campos criptografados adicionados com sucesso em Shadow Mode');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro na migração:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔄 Revertendo campos criptografados...');
      
      // Remover índices
      await queryInterface.removeIndex('Employees', 'idx_employees_name_search', { transaction });
      await queryInterface.removeIndex('Employees', 'idx_employees_cpf_search', { transaction });
      await queryInterface.removeIndex('Companies', 'idx_companies_name_search', { transaction });
      await queryInterface.removeIndex('Companies', 'idx_companies_cnpj_search', { transaction });
      await queryInterface.removeIndex('Units', 'idx_units_name_search', { transaction });
      await queryInterface.removeIndex('Units', 'idx_units_cnpj_search', { transaction });
      
      // Remover campos - EMPLOYEES
      await queryInterface.removeColumn('Employees', 'name_encrypted', { transaction });
      await queryInterface.removeColumn('Employees', 'name_search_hash', { transaction });
      await queryInterface.removeColumn('Employees', 'cpf_encrypted', { transaction });
      await queryInterface.removeColumn('Employees', 'cpf_search_hash', { transaction });
      await queryInterface.removeColumn('Employees', 'phone_encrypted', { transaction });
      await queryInterface.removeColumn('Employees', 'address_encrypted', { transaction });
      await queryInterface.removeColumn('Employees', 'email_encrypted', { transaction });
      
      // Remover campos - USERS
      await queryInterface.removeColumn('Users', 'name_encrypted', { transaction });
      await queryInterface.removeColumn('Users', 'name_search_hash', { transaction });
      await queryInterface.removeColumn('Users', 'phone_encrypted', { transaction });
      await queryInterface.removeColumn('Users', 'address_encrypted', { transaction });
      
      // Remover campos - COMPANIES
      await queryInterface.removeColumn('Companies', 'name_encrypted', { transaction });
      await queryInterface.removeColumn('Companies', 'name_search_hash', { transaction });
      await queryInterface.removeColumn('Companies', 'cnpj_encrypted', { transaction });
      await queryInterface.removeColumn('Companies', 'cnpj_search_hash', { transaction });
      await queryInterface.removeColumn('Companies', 'phone_encrypted', { transaction });
      await queryInterface.removeColumn('Companies', 'address_encrypted', { transaction });
      await queryInterface.removeColumn('Companies', 'email_encrypted', { transaction });
      
      // Remover campos - UNITS
      await queryInterface.removeColumn('Units', 'name_encrypted', { transaction });
      await queryInterface.removeColumn('Units', 'name_search_hash', { transaction });
      await queryInterface.removeColumn('Units', 'cnpj_encrypted', { transaction });
      await queryInterface.removeColumn('Units', 'cnpj_search_hash', { transaction });
      await queryInterface.removeColumn('Units', 'phone_encrypted', { transaction });
      await queryInterface.removeColumn('Units', 'address_encrypted', { transaction });
      await queryInterface.removeColumn('Units', 'email_encrypted', { transaction });
      
      await transaction.commit();
      console.log('✅ Reversão concluída com sucesso');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro na reversão:', error);
      throw error;
    }
  }
};
