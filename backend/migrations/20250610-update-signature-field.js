'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Alterar o campo signature para permitir valores nulos
    await queryInterface.changeColumn('EquipmentDeliveries', 'signature', {
      type: Sequelize.TEXT,
      allowNull: true,
      comment: 'Código de verificação da confirmação digital ou null se aguardando confirmação'
    });

    // Atualizar registros existentes que têm "CONFIRMACAO_EMAIL" para null
    await queryInterface.sequelize.query(`
      UPDATE "EquipmentDeliveries" 
      SET signature = NULL 
      WHERE signature = 'CONFIRMACAO_EMAIL'
    `);

    console.log('✅ Campo signature atualizado para permitir valores nulos');
    console.log('✅ Registros com "CONFIRMACAO_EMAIL" atualizados para null');
  },

  async down(queryInterface, Sequelize) {
    // Reverter: definir um valor padrão para registros nulos antes de tornar o campo obrigatório
    await queryInterface.sequelize.query(`
      UPDATE "EquipmentDeliveries" 
      SET signature = 'AGUARDANDO_CONFIRMACAO' 
      WHERE signature IS NULL
    `);

    // Reverter o campo signature para não permitir valores nulos
    await queryInterface.changeColumn('EquipmentDeliveries', 'signature', {
      type: Sequelize.TEXT,
      allowNull: false
    });

    console.log('✅ Campo signature revertido para não permitir valores nulos');
  }
};
