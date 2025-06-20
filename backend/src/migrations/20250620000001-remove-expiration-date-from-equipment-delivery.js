'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🗑️ Removendo campo expirationDate da tabela EquipmentDeliveries...');
      
      // Verificar se a coluna existe antes de tentar removê-la
      const tableDescription = await queryInterface.describeTable('EquipmentDeliveries');
      
      if (tableDescription.expirationDate) {
        await queryInterface.removeColumn('EquipmentDeliveries', 'expirationDate', { transaction });
        console.log('✅ Campo expirationDate removido com sucesso');
      } else {
        console.log('ℹ️ Campo expirationDate não existe na tabela');
      }
      
      await transaction.commit();
      console.log('✅ Migração concluída com sucesso');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro na migração:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔄 Revertendo: Adicionando campo expirationDate na tabela EquipmentDeliveries...');
      
      await queryInterface.addColumn('EquipmentDeliveries', 'expirationDate', {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data de validade do EPI'
      }, { transaction });
      
      await transaction.commit();
      console.log('✅ Reversão concluída com sucesso');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro na reversão:', error);
      throw error;
    }
  }
};
