'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    try {
      // Adicionar campos para controle de renovações na tabela TrainingDeliveries
      await queryInterface.addColumn('TrainingDeliveries', 'isRenewal', {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
        allowNull: false,
        comment: 'Indica se este treinamento é uma renovação/reciclagem'
      });

      await queryInterface.addColumn('TrainingDeliveries', 'renewedByDeliveryId', {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'TrainingDeliveries',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
        comment: 'ID do treinamento que renovou este (se este foi renovado)'
      });

      await queryInterface.addColumn('TrainingDeliveries', 'renewsDeliveryId', {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'TrainingDeliveries',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
        comment: 'ID do treinamento que este renova (se este é uma renovação)'
      });

      await queryInterface.addColumn('TrainingDeliveries', 'renewalReason', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Motivo da renovação (vencimento, atualização, etc.)'
      });

      console.log('✅ Campos de renovação adicionados com sucesso');
    } catch (error) {
      console.error('❌ Erro ao adicionar campos de renovação:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    try {
      // Remover campos de renovação
      await queryInterface.removeColumn('TrainingDeliveries', 'renewalReason');
      await queryInterface.removeColumn('TrainingDeliveries', 'renewsDeliveryId');
      await queryInterface.removeColumn('TrainingDeliveries', 'renewedByDeliveryId');
      await queryInterface.removeColumn('TrainingDeliveries', 'isRenewal');

      console.log('✅ Campos de renovação removidos com sucesso');
    } catch (error) {
      console.error('❌ Erro ao remover campos de renovação:', error);
      throw error;
    }
  }
};
