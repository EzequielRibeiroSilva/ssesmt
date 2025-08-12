'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Adicionar novos campos para sistema de renovação de treinamentos
    await queryInterface.addColumn('TrainingDeliveries', 'renewedByDeliveryId', {
      type: Sequelize.UUID,
      allowNull: true,
      references: {
        model: 'TrainingDeliveries',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
      comment: 'ID do treinamento que renovou este treinamento (se foi renovado)'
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
      comment: 'ID do treinamento que este treinamento está renovando'
    });

    await queryInterface.addColumn('TrainingDeliveries', 'isRenewal', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Indica se este treinamento é uma renovação de outro'
    });

    await queryInterface.addColumn('TrainingDeliveries', 'renewalNotes', {
      type: Sequelize.TEXT,
      allowNull: true,
      comment: 'Observações específicas sobre a renovação'
    });

    // Atualizar ENUM do status para incluir 'renovado'
    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_TrainingDeliveries_status" ADD VALUE 'renovado';
    `);

    // Criar índices para performance das consultas de renovação
    await queryInterface.addIndex('TrainingDeliveries', ['renewedByDeliveryId'], {
      name: 'training_delivery_renewed_by_idx'
    });

    await queryInterface.addIndex('TrainingDeliveries', ['renewsDeliveryId'], {
      name: 'training_delivery_renews_idx'
    });

    await queryInterface.addIndex('TrainingDeliveries', ['isRenewal'], {
      name: 'training_delivery_is_renewal_idx'
    });

    // Índice composto para buscar renovações por colaborador e tipo
    await queryInterface.addIndex('TrainingDeliveries', ['EmployeeId', 'TrainingId', 'isRenewal'], {
      name: 'training_delivery_employee_training_renewal_idx'
    });
  },

  async down(queryInterface, Sequelize) {
    // Remover índices
    await queryInterface.removeIndex('TrainingDeliveries', 'training_delivery_renewed_by_idx');
    await queryInterface.removeIndex('TrainingDeliveries', 'training_delivery_renews_idx');
    await queryInterface.removeIndex('TrainingDeliveries', 'training_delivery_is_renewal_idx');
    await queryInterface.removeIndex('TrainingDeliveries', 'training_delivery_employee_training_renewal_idx');

    // Remover colunas
    await queryInterface.removeColumn('TrainingDeliveries', 'renewedByDeliveryId');
    await queryInterface.removeColumn('TrainingDeliveries', 'renewsDeliveryId');
    await queryInterface.removeColumn('TrainingDeliveries', 'isRenewal');
    await queryInterface.removeColumn('TrainingDeliveries', 'renewalNotes');

    // Nota: Não removemos o valor 'renovado' do ENUM pois pode causar problemas
    // se houver dados existentes. Em produção, seria necessário uma estratégia
    // mais cuidadosa para reverter mudanças no ENUM.
  }
};
