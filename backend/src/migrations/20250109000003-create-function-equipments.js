'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔧 Criando tabela FunctionEquipments (Relacionamento Função-EPI)...');

      // Criar tabela FunctionEquipments
      await queryInterface.createTable('FunctionEquipments', {
        id: {
          type: Sequelize.UUID,
          defaultValue: Sequelize.UUIDV4,
          primaryKey: true,
          allowNull: false
        },
        functionId: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: 'Functions',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
          comment: 'ID da função'
        },
        equipmentId: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: 'Equipment',
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
          comment: 'ID do equipamento/EPI'
        },
        mandatory: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: true,
          comment: 'Indica se o EPI é obrigatório para esta função'
        },
        priority: {
          type: Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 1,
          comment: 'Prioridade do EPI (1=alta, 2=média, 3=baixa)'
        },
        notes: {
          type: Sequelize.TEXT,
          allowNull: true,
          comment: 'Observações específicas sobre o uso do EPI nesta função'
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
      await queryInterface.addIndex('FunctionEquipments', ['functionId'], {
        name: 'idx_function_equipments_function_id',
        transaction
      });

      await queryInterface.addIndex('FunctionEquipments', ['equipmentId'], {
        name: 'idx_function_equipments_equipment_id',
        transaction
      });

      await queryInterface.addIndex('FunctionEquipments', ['mandatory'], {
        name: 'idx_function_equipments_mandatory',
        transaction
      });

      await queryInterface.addIndex('FunctionEquipments', ['priority'], {
        name: 'idx_function_equipments_priority',
        transaction
      });

      // Índice único para evitar duplicatas
      await queryInterface.addIndex('FunctionEquipments', ['functionId', 'equipmentId'], {
        name: 'idx_function_equipments_unique',
        unique: true,
        transaction
      });

      console.log('✅ Tabela FunctionEquipments criada com sucesso!');
      await transaction.commit();
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao criar tabela FunctionEquipments:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔄 Removendo tabela FunctionEquipments...');

      // Remover índices
      await queryInterface.removeIndex('FunctionEquipments', 'idx_function_equipments_function_id', { transaction });
      await queryInterface.removeIndex('FunctionEquipments', 'idx_function_equipments_equipment_id', { transaction });
      await queryInterface.removeIndex('FunctionEquipments', 'idx_function_equipments_mandatory', { transaction });
      await queryInterface.removeIndex('FunctionEquipments', 'idx_function_equipments_priority', { transaction });
      await queryInterface.removeIndex('FunctionEquipments', 'idx_function_equipments_unique', { transaction });

      // Remover tabela
      await queryInterface.dropTable('FunctionEquipments', { transaction });

      console.log('✅ Tabela FunctionEquipments removida com sucesso!');
      await transaction.commit();
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao remover tabela FunctionEquipments:', error);
      throw error;
    }
  }
};
