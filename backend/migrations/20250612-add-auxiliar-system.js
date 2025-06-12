'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      // 1. Atualizar ENUM do campo 'type' para incluir 'auxiliar'
      await queryInterface.sequelize.query(`
        ALTER TYPE "enum_Users_type" ADD VALUE 'auxiliar';
      `, { transaction });

      // 2. Adicionar campo 'createdBy' na tabela Users para rastrear quem criou o auxiliar
      await queryInterface.addColumn('Users', 'createdBy', {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'Users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
        comment: 'ID do usuário que criou este auxiliar (apenas para auxiliares)'
      }, { transaction });

      // 3. Adicionar campo 'isActive' para controlar status dos auxiliares
      await queryInterface.addColumn('Users', 'isActive', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Status ativo/inativo do usuário (especialmente para auxiliares)'
      }, { transaction });

      // 4. Criar tabela AuxiliarUnitAccess para controlar acesso dos auxiliares às unidades
      await queryInterface.createTable('AuxiliarUnitAccess', {
        id: {
          type: Sequelize.UUID,
          defaultValue: Sequelize.UUIDV4,
          primaryKey: true,
          allowNull: false
        },
        auxiliarId: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: 'Users',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
          comment: 'ID do usuário auxiliar'
        },
        unitId: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: 'Units',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
          comment: 'ID da unidade à qual o auxiliar tem acesso'
        },
        createdBy: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: 'Users',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
          comment: 'ID do usuário comum que concedeu este acesso'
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

      // 5. Criar índices para otimizar consultas
      await queryInterface.addIndex('AuxiliarUnitAccess', ['auxiliarId'], {
        name: 'idx_auxiliar_unit_access_auxiliar_id',
        transaction
      });

      await queryInterface.addIndex('AuxiliarUnitAccess', ['unitId'], {
        name: 'idx_auxiliar_unit_access_unit_id',
        transaction
      });

      await queryInterface.addIndex('AuxiliarUnitAccess', ['createdBy'], {
        name: 'idx_auxiliar_unit_access_created_by',
        transaction
      });

      // 6. Criar índice composto para consultas de auxiliar + unidade
      await queryInterface.addIndex('AuxiliarUnitAccess', ['auxiliarId', 'unitId'], {
        name: 'idx_auxiliar_unit_access_auxiliar_unit',
        unique: true,
        transaction
      });

      // 7. Criar índice no campo 'type' da tabela Users para otimizar consultas por role
      await queryInterface.addIndex('Users', ['type'], {
        name: 'idx_users_type',
        transaction
      });

      // 8. Criar índice no campo 'createdBy' da tabela Users
      await queryInterface.addIndex('Users', ['createdBy'], {
        name: 'idx_users_created_by',
        transaction
      });

      await transaction.commit();
      console.log('✅ Migração do sistema de auxiliares executada com sucesso!');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro na migração do sistema de auxiliares:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      // 1. Remover índices
      await queryInterface.removeIndex('Users', 'idx_users_created_by', { transaction });
      await queryInterface.removeIndex('Users', 'idx_users_type', { transaction });
      await queryInterface.removeIndex('AuxiliarUnitAccess', 'idx_auxiliar_unit_access_auxiliar_unit', { transaction });
      await queryInterface.removeIndex('AuxiliarUnitAccess', 'idx_auxiliar_unit_access_created_by', { transaction });
      await queryInterface.removeIndex('AuxiliarUnitAccess', 'idx_auxiliar_unit_access_unit_id', { transaction });
      await queryInterface.removeIndex('AuxiliarUnitAccess', 'idx_auxiliar_unit_access_auxiliar_id', { transaction });

      // 2. Remover tabela AuxiliarUnitAccess
      await queryInterface.dropTable('AuxiliarUnitAccess', { transaction });

      // 3. Remover colunas adicionadas na tabela Users
      await queryInterface.removeColumn('Users', 'isActive', { transaction });
      await queryInterface.removeColumn('Users', 'createdBy', { transaction });

      // 4. Remover 'auxiliar' do ENUM (mais complexo, requer recriação do tipo)
      // Por segurança, vamos apenas marcar como deprecated em comentário
      console.log('⚠️ ATENÇÃO: O valor "auxiliar" permanece no ENUM por segurança. Remova manualmente se necessário.');

      await transaction.commit();
      console.log('✅ Rollback da migração do sistema de auxiliares executado com sucesso!');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro no rollback da migração do sistema de auxiliares:', error);
      throw error;
    }
  }
};
