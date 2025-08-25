'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔐 Iniciando migration para campos de criptografia...');

      // Adicionar campos de criptografia para Users
      await queryInterface.addColumn('Users', 'name_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Nome criptografado do usuário'
      }, { transaction });

      await queryInterface.addColumn('Users', 'phone_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Telefone criptografado do usuário'
      }, { transaction });

      await queryInterface.addColumn('Users', 'address_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Endereço criptografado do usuário'
      }, { transaction });

      // Adicionar campos de criptografia para Employees
      await queryInterface.addColumn('Employees', 'name_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Nome criptografado do funcionário'
      }, { transaction });

      await queryInterface.addColumn('Employees', 'cpf_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'CPF criptografado do funcionário'
      }, { transaction });

      await queryInterface.addColumn('Employees', 'phone_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Telefone criptografado do funcionário'
      }, { transaction });

      await queryInterface.addColumn('Employees', 'address_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Endereço criptografado do funcionário'
      }, { transaction });

      // Adicionar campos de criptografia para Companies
      await queryInterface.addColumn('Companies', 'name_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Razão social criptografada da empresa'
      }, { transaction });

      await queryInterface.addColumn('Companies', 'cnpj_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'CNPJ criptografado da empresa'
      }, { transaction });

      await queryInterface.addColumn('Companies', 'phone_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Telefone criptografado da empresa'
      }, { transaction });

      await queryInterface.addColumn('Companies', 'address_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Endereço criptografado da empresa'
      }, { transaction });

      await queryInterface.addColumn('Companies', 'email_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Email criptografado da empresa'
      }, { transaction });

      // Adicionar campos de criptografia para Units
      await queryInterface.addColumn('Units', 'name_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Nome criptografado da unidade'
      }, { transaction });

      await queryInterface.addColumn('Units', 'cnpj_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'CNPJ criptografado da unidade'
      }, { transaction });

      await queryInterface.addColumn('Units', 'phone_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Telefone criptografado da unidade'
      }, { transaction });

      await queryInterface.addColumn('Units', 'address_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Endereço criptografado da unidade'
      }, { transaction });

      await queryInterface.addColumn('Units', 'email_encrypted', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Email criptografado da unidade'
      }, { transaction });

      // Adicionar campos de metadados de criptografia para todas as tabelas
      const tables = ['Users', 'Employees', 'Companies', 'Units'];
      
      for (const table of tables) {
        await queryInterface.addColumn(table, 'encryption_key_version', {
          type: Sequelize.INTEGER,
          allowNull: true,
          defaultValue: 1,
          comment: 'Versão da chave de criptografia utilizada'
        }, { transaction });

        await queryInterface.addColumn(table, 'encryption_enabled', {
          type: Sequelize.BOOLEAN,
          allowNull: true,
          defaultValue: false,
          comment: 'Indica se os dados estão criptografados'
        }, { transaction });

        await queryInterface.addColumn(table, 'last_encryption_update', {
          type: Sequelize.DATE,
          allowNull: true,
          comment: 'Data da última atualização de criptografia'
        }, { transaction });
      }

      // Criar índices para performance
      await queryInterface.addIndex('Users', ['encryption_enabled'], {
        name: 'idx_users_encryption_enabled',
        transaction
      });

      await queryInterface.addIndex('Employees', ['encryption_enabled'], {
        name: 'idx_employees_encryption_enabled',
        transaction
      });

      await queryInterface.addIndex('Companies', ['encryption_enabled'], {
        name: 'idx_companies_encryption_enabled',
        transaction
      });

      await queryInterface.addIndex('Units', ['encryption_enabled'], {
        name: 'idx_units_encryption_enabled',
        transaction
      });

      await transaction.commit();
      console.log('✅ Migration de criptografia concluída com sucesso!');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro na migration de criptografia:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔄 Revertendo migration de criptografia...');

      const tables = ['Users', 'Employees', 'Companies', 'Units'];
      
      // Remover índices
      await queryInterface.removeIndex('Users', 'idx_users_encryption_enabled', { transaction });
      await queryInterface.removeIndex('Employees', 'idx_employees_encryption_enabled', { transaction });
      await queryInterface.removeIndex('Companies', 'idx_companies_encryption_enabled', { transaction });
      await queryInterface.removeIndex('Units', 'idx_units_encryption_enabled', { transaction });

      // Remover campos de metadados
      for (const table of tables) {
        await queryInterface.removeColumn(table, 'encryption_key_version', { transaction });
        await queryInterface.removeColumn(table, 'encryption_enabled', { transaction });
        await queryInterface.removeColumn(table, 'last_encryption_update', { transaction });
      }

      // Remover campos criptografados específicos
      const encryptedFields = {
        'Users': ['name_encrypted', 'phone_encrypted', 'address_encrypted'],
        'Employees': ['name_encrypted', 'cpf_encrypted', 'phone_encrypted', 'address_encrypted'],
        'Companies': ['name_encrypted', 'cnpj_encrypted', 'phone_encrypted', 'address_encrypted', 'email_encrypted'],
        'Units': ['name_encrypted', 'cnpj_encrypted', 'phone_encrypted', 'address_encrypted', 'email_encrypted']
      };

      for (const [table, fields] of Object.entries(encryptedFields)) {
        for (const field of fields) {
          await queryInterface.removeColumn(table, field, { transaction });
        }
      }

      await transaction.commit();
      console.log('✅ Reversão da migration de criptografia concluída!');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao reverter migration de criptografia:', error);
      throw error;
    }
  }
};
