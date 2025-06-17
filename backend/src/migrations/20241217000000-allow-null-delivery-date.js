'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Alterar a coluna deliveryDate para permitir NULL
    await queryInterface.changeColumn('EquipmentDeliveries', 'deliveryDate', {
      type: Sequelize.DATE,
      allowNull: true,
      comment: 'Data de entrega - pode ser null para devoluções onde será preenchida automaticamente'
    });
  },

  async down(queryInterface, Sequelize) {
    // Reverter a alteração - voltar a não permitir NULL
    // Primeiro, atualizar registros NULL para uma data padrão
    await queryInterface.sequelize.query(`
      UPDATE "EquipmentDeliveries" 
      SET "deliveryDate" = "createdAt" 
      WHERE "deliveryDate" IS NULL
    `);
    
    // Depois alterar a coluna para não permitir NULL
    await queryInterface.changeColumn('EquipmentDeliveries', 'deliveryDate', {
      type: Sequelize.DATE,
      allowNull: false
    });
  }
};
