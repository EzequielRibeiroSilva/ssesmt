'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔑 Criando tabela KeyRotations para gestão de chaves de segurança...');
      
      await queryInterface.createTable('KeyRotations', {
        id: {
          type: Sequelize.UUID,
          defaultValue: Sequelize.UUIDV4,
          primaryKey: true
        },
        executedBy: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: 'Users',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'RESTRICT',
          comment: 'ID do usuário que executou a rotação'
        },
        keyType: {
          type: Sequelize.ENUM('jwt', 'encryption', 'both'),
          allowNull: false,
          comment: 'Tipo de chave rotacionada'
        },
        jwtKeyHash: {
          type: Sequelize.STRING(64),
          allowNull: true,
          comment: 'Hash SHA-256 da nova chave JWT'
        },
        encryptionKeyHash: {
          type: Sequelize.STRING(64),
          allowNull: true,
          comment: 'Hash SHA-256 da nova chave de criptografia'
        },
        status: {
          type: Sequelize.ENUM('success', 'error', 'rollback'),
          allowNull: false,
          comment: 'Status da operação'
        },
        errorMessage: {
          type: Sequelize.TEXT,
          allowNull: true,
          comment: 'Mensagem de erro se a operação falhou'
        },
        validationResults: {
          type: Sequelize.JSONB,
          allowNull: true,
          comment: 'Resultados das validações realizadas'
        },
        rollbackData: {
          type: Sequelize.JSONB,
          allowNull: true,
          comment: 'Dados para rollback em caso de falha'
        },
        executionTime: {
          type: Sequelize.INTEGER,
          allowNull: true,
          comment: 'Tempo de execução em milissegundos'
        },
        ipAddress: {
          type: Sequelize.STRING(45),
          allowNull: true,
          comment: 'IP do usuário que executou a rotação'
        },
        userAgent: {
          type: Sequelize.TEXT,
          allowNull: true,
          comment: 'User agent do navegador'
        },
        createdAt: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
        },
        updatedAt: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
        }
      }, { 
        transaction,
        comment: 'Tabela para histórico de rotações de chaves de segurança'
      });
      
      // Criar índices para performance
      console.log('📊 Criando índices para tabela KeyRotations...');
      
      await queryInterface.addIndex('KeyRotations', ['executedBy'], {
        name: 'idx_key_rotations_executed_by',
        transaction
      });
      
      await queryInterface.addIndex('KeyRotations', ['status'], {
        name: 'idx_key_rotations_status',
        transaction
      });
      
      await queryInterface.addIndex('KeyRotations', ['keyType'], {
        name: 'idx_key_rotations_key_type',
        transaction
      });
      
      await queryInterface.addIndex('KeyRotations', ['createdAt'], {
        name: 'idx_key_rotations_created_at',
        transaction
      });
      
      await transaction.commit();
      console.log('✅ Tabela KeyRotations criada com sucesso');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao criar tabela KeyRotations:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔄 Removendo tabela KeyRotations...');
      
      // Remover índices
      await queryInterface.removeIndex('KeyRotations', 'idx_key_rotations_executed_by', { transaction });
      await queryInterface.removeIndex('KeyRotations', 'idx_key_rotations_status', { transaction });
      await queryInterface.removeIndex('KeyRotations', 'idx_key_rotations_key_type', { transaction });
      await queryInterface.removeIndex('KeyRotations', 'idx_key_rotations_created_at', { transaction });
      
      // Remover ENUMs
      await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_KeyRotations_keyType";', { transaction });
      await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_KeyRotations_status";', { transaction });
      
      // Remover tabela
      await queryInterface.dropTable('KeyRotations', { transaction });
      
      await transaction.commit();
      console.log('✅ Tabela KeyRotations removida com sucesso');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao remover tabela KeyRotations:', error);
      throw error;
    }
  }
};
