'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔍 Adicionando campos de hash para busca...');
      
      // Verificar se os campos já existem antes de adicionar
      const employeesTable = await queryInterface.describeTable('Employees');
      const usersTable = await queryInterface.describeTable('Users');
      const companiesTable = await queryInterface.describeTable('Companies');
      const unitsTable = await queryInterface.describeTable('Units');
      
      // ========================================
      // EMPLOYEES - Campos de hash
      // ========================================
      if (!employeesTable.name_search_hash) {
        await queryInterface.addColumn('Employees', 'name_search_hash', {
          type: Sequelize.STRING(64),
          allowNull: true,
          comment: 'Hash SHA-256 para busca por nome'
        }, { transaction });
      }
      
      if (!employeesTable.cpf_search_hash) {
        await queryInterface.addColumn('Employees', 'cpf_search_hash', {
          type: Sequelize.STRING(64),
          allowNull: true,
          comment: 'Hash SHA-256 para busca por CPF'
        }, { transaction });
      }
      
      // ========================================
      // USERS - Campos de hash
      // ========================================
      if (!usersTable.name_search_hash) {
        await queryInterface.addColumn('Users', 'name_search_hash', {
          type: Sequelize.STRING(64),
          allowNull: true,
          comment: 'Hash SHA-256 para busca por nome'
        }, { transaction });
      }
      
      // ========================================
      // COMPANIES - Campos de hash
      // ========================================
      if (!companiesTable.name_search_hash) {
        await queryInterface.addColumn('Companies', 'name_search_hash', {
          type: Sequelize.STRING(64),
          allowNull: true,
          comment: 'Hash SHA-256 para busca por nome'
        }, { transaction });
      }
      
      if (!companiesTable.cnpj_search_hash) {
        await queryInterface.addColumn('Companies', 'cnpj_search_hash', {
          type: Sequelize.STRING(64),
          allowNull: true,
          comment: 'Hash SHA-256 para busca por CNPJ'
        }, { transaction });
      }
      
      // ========================================
      // UNITS - Campos de hash
      // ========================================
      if (!unitsTable.name_search_hash) {
        await queryInterface.addColumn('Units', 'name_search_hash', {
          type: Sequelize.STRING(64),
          allowNull: true,
          comment: 'Hash SHA-256 para busca por nome'
        }, { transaction });
      }
      
      if (!unitsTable.cnpj_search_hash) {
        await queryInterface.addColumn('Units', 'cnpj_search_hash', {
          type: Sequelize.STRING(64),
          allowNull: true,
          comment: 'Hash SHA-256 para busca por CNPJ'
        }, { transaction });
      }
      
      // ========================================
      // ÍNDICES PARA BUSCA EFICIENTE
      // ========================================
      console.log('📊 Criando índices para busca eficiente...');
      
      try {
        await queryInterface.addIndex('Employees', ['name_search_hash'], {
          name: 'idx_employees_name_search',
          transaction
        });
      } catch (error) {
        if (!error.message.includes('already exists')) {
          throw error;
        }
      }
      
      try {
        await queryInterface.addIndex('Employees', ['cpf_search_hash'], {
          name: 'idx_employees_cpf_search',
          transaction
        });
      } catch (error) {
        if (!error.message.includes('already exists')) {
          throw error;
        }
      }
      
      try {
        await queryInterface.addIndex('Companies', ['name_search_hash'], {
          name: 'idx_companies_name_search',
          transaction
        });
      } catch (error) {
        if (!error.message.includes('already exists')) {
          throw error;
        }
      }
      
      try {
        await queryInterface.addIndex('Companies', ['cnpj_search_hash'], {
          name: 'idx_companies_cnpj_search',
          transaction
        });
      } catch (error) {
        if (!error.message.includes('already exists')) {
          throw error;
        }
      }
      
      try {
        await queryInterface.addIndex('Units', ['name_search_hash'], {
          name: 'idx_units_name_search',
          transaction
        });
      } catch (error) {
        if (!error.message.includes('already exists')) {
          throw error;
        }
      }
      
      try {
        await queryInterface.addIndex('Units', ['cnpj_search_hash'], {
          name: 'idx_units_cnpj_search',
          transaction
        });
      } catch (error) {
        if (!error.message.includes('already exists')) {
          throw error;
        }
      }
      
      await transaction.commit();
      console.log('✅ Campos de hash e índices adicionados com sucesso');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro na migração:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔄 Revertendo campos de hash...');
      
      // Remover índices
      try {
        await queryInterface.removeIndex('Employees', 'idx_employees_name_search', { transaction });
      } catch (error) {
        console.log('Índice idx_employees_name_search não existe');
      }
      
      try {
        await queryInterface.removeIndex('Employees', 'idx_employees_cpf_search', { transaction });
      } catch (error) {
        console.log('Índice idx_employees_cpf_search não existe');
      }
      
      try {
        await queryInterface.removeIndex('Companies', 'idx_companies_name_search', { transaction });
      } catch (error) {
        console.log('Índice idx_companies_name_search não existe');
      }
      
      try {
        await queryInterface.removeIndex('Companies', 'idx_companies_cnpj_search', { transaction });
      } catch (error) {
        console.log('Índice idx_companies_cnpj_search não existe');
      }
      
      try {
        await queryInterface.removeIndex('Units', 'idx_units_name_search', { transaction });
      } catch (error) {
        console.log('Índice idx_units_name_search não existe');
      }
      
      try {
        await queryInterface.removeIndex('Units', 'idx_units_cnpj_search', { transaction });
      } catch (error) {
        console.log('Índice idx_units_cnpj_search não existe');
      }
      
      // Remover campos de hash
      await queryInterface.removeColumn('Employees', 'name_search_hash', { transaction });
      await queryInterface.removeColumn('Employees', 'cpf_search_hash', { transaction });
      await queryInterface.removeColumn('Users', 'name_search_hash', { transaction });
      await queryInterface.removeColumn('Companies', 'name_search_hash', { transaction });
      await queryInterface.removeColumn('Companies', 'cnpj_search_hash', { transaction });
      await queryInterface.removeColumn('Units', 'name_search_hash', { transaction });
      await queryInterface.removeColumn('Units', 'cnpj_search_hash', { transaction });
      
      await transaction.commit();
      console.log('✅ Reversão concluída com sucesso');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro na reversão:', error);
      throw error;
    }
  }
};
