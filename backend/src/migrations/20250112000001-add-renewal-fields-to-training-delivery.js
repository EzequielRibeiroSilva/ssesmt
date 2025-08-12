'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    try {
      console.log('🔄 Iniciando migration: Adicionando campos de renovação...');

      // 1. Adicionar novo status 'renovado' ao ENUM
      await queryInterface.sequelize.query(`
        ALTER TYPE "enum_TrainingDeliveries_status" ADD VALUE 'renovado';
      `);
      console.log('✅ Status "renovado" adicionado ao ENUM');

      // 2. Adicionar campo originalTrainingId
      await queryInterface.addColumn('TrainingDeliveries', 'originalTrainingId', {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'TrainingDeliveries',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
        comment: 'ID do treinamento original que está sendo renovado'
      });
      console.log('✅ Campo originalTrainingId adicionado');

      // 3. Adicionar campo isRenewal
      await queryInterface.addColumn('TrainingDeliveries', 'isRenewal', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Indica se este treinamento é uma renovação'
      });
      console.log('✅ Campo isRenewal adicionado');

      // 4. Adicionar campo renewalNotes
      await queryInterface.addColumn('TrainingDeliveries', 'renewalNotes', {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Observações específicas sobre a renovação'
      });
      console.log('✅ Campo renewalNotes adicionado');

      // 5. Adicionar campo renewedAt
      await queryInterface.addColumn('TrainingDeliveries', 'renewedAt', {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data em que este treinamento foi marcado como renovado'
      });
      console.log('✅ Campo renewedAt adicionado');

      // 6. Adicionar índices para performance
      await queryInterface.addIndex('TrainingDeliveries', ['originalTrainingId'], {
        name: 'training_delivery_original_training_idx'
      });
      console.log('✅ Índice originalTrainingId criado');

      await queryInterface.addIndex('TrainingDeliveries', ['isRenewal'], {
        name: 'training_delivery_is_renewal_idx'
      });
      console.log('✅ Índice isRenewal criado');

      await queryInterface.addIndex('TrainingDeliveries', ['originalTrainingId', 'isRenewal'], {
        name: 'training_delivery_renewal_chain_idx'
      });
      console.log('✅ Índice composto renewal_chain criado');

      console.log('🎉 Migration concluída com sucesso!');

    } catch (error) {
      console.error('❌ Erro na migration:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    try {
      console.log('🔄 Revertendo migration: Removendo campos de renovação...');

      // Remover índices
      await queryInterface.removeIndex('TrainingDeliveries', 'training_delivery_renewal_chain_idx');
      await queryInterface.removeIndex('TrainingDeliveries', 'training_delivery_is_renewal_idx');
      await queryInterface.removeIndex('TrainingDeliveries', 'training_delivery_original_training_idx');
      console.log('✅ Índices removidos');

      // Remover colunas
      await queryInterface.removeColumn('TrainingDeliveries', 'renewedAt');
      await queryInterface.removeColumn('TrainingDeliveries', 'renewalNotes');
      await queryInterface.removeColumn('TrainingDeliveries', 'isRenewal');
      await queryInterface.removeColumn('TrainingDeliveries', 'originalTrainingId');
      console.log('✅ Colunas removidas');

      // Nota: Não removemos o valor 'renovado' do ENUM para evitar problemas
      // com dados existentes. Em produção, isso seria tratado separadamente.
      console.log('⚠️ Status "renovado" mantido no ENUM por segurança');

      console.log('🎉 Rollback concluído!');

    } catch (error) {
      console.error('❌ Erro no rollback:', error);
      throw error;
    }
  }
};
