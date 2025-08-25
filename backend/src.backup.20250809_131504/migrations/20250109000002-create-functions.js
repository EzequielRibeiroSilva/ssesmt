'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔧 Criando tabela Functions (Funções)...');

      // Criar tabela Functions
      await queryInterface.createTable('Functions', {
        id: {
          type: Sequelize.UUID,
          defaultValue: Sequelize.UUIDV4,
          primaryKey: true,
          allowNull: false
        },
        name: {
          type: Sequelize.STRING(100),
          allowNull: false,
          comment: 'Nome da função (ex: Soldador, Eletricista)'
        },
        description: {
          type: Sequelize.TEXT,
          allowNull: true,
          comment: 'Descrição detalhada da função'
        },
        riskLevel: {
          type: Sequelize.ENUM('baixo', 'médio', 'alto'),
          allowNull: false,
          defaultValue: 'médio',
          comment: 'Nível de risco da função'
        },
        isActive: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: true,
          comment: 'Indica se a função está ativa'
        },
        companyId: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: 'Companies',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
          comment: 'ID da empresa proprietária da função'
        },
        // Campos de criptografia
        name_encrypted: {
          type: Sequelize.TEXT,
          allowNull: true,
          comment: 'Nome criptografado'
        },
        description_encrypted: {
          type: Sequelize.TEXT,
          allowNull: true,
          comment: 'Descrição criptografada'
        },
        encryption_key_version: {
          type: Sequelize.INTEGER,
          allowNull: true,
          defaultValue: 1,
          comment: 'Versão da chave de criptografia'
        },
        encryption_enabled: {
          type: Sequelize.BOOLEAN,
          allowNull: true,
          defaultValue: false,
          comment: 'Indica se os dados estão criptografados'
        },
        last_encryption_update: {
          type: Sequelize.DATE,
          allowNull: true,
          comment: 'Data da última atualização de criptografia'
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
      }, { transaction });

      // Criar índices para performance
      await queryInterface.addIndex('Functions', ['companyId'], {
        name: 'idx_functions_company_id',
        transaction
      });

      await queryInterface.addIndex('Functions', ['isActive'], {
        name: 'idx_functions_is_active',
        transaction
      });

      await queryInterface.addIndex('Functions', ['riskLevel'], {
        name: 'idx_functions_risk_level',
        transaction
      });

      await queryInterface.addIndex('Functions', ['name', 'companyId'], {
        name: 'idx_functions_name_company',
        unique: true,
        transaction
      });

      console.log('✅ Tabela Functions criada com sucesso!');
      await transaction.commit();
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao criar tabela Functions:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔄 Removendo tabela Functions...');

      // Remover índices
      await queryInterface.removeIndex('Functions', 'idx_functions_company_id', { transaction });
      await queryInterface.removeIndex('Functions', 'idx_functions_is_active', { transaction });
      await queryInterface.removeIndex('Functions', 'idx_functions_risk_level', { transaction });
      await queryInterface.removeIndex('Functions', 'idx_functions_name_company', { transaction });

      // Remover tabela
      await queryInterface.dropTable('Functions', { transaction });

      console.log('✅ Tabela Functions removida com sucesso!');
      await transaction.commit();
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao remover tabela Functions:', error);
      throw error;
    }
  }
};
