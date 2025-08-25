'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('DigitalConfirmations', 'geocodedAddress', {
      type: Sequelize.TEXT,
      allowNull: true,
      comment: 'Endereço amigável convertido das coordenadas via geocodificação'
    });

    await queryInterface.addColumn('DigitalConfirmations', 'geocodingDate', {
      type: Sequelize.DATE,
      allowNull: true,
      comment: 'Data/hora quando a geocodificação foi processada'
    });

    await queryInterface.addColumn('DigitalConfirmations', 'geocodingStatus', {
      type: Sequelize.ENUM('pending', 'success', 'failed'),
      allowNull: false,
      defaultValue: 'pending',
      comment: 'Status do processamento de geocodificação'
    });

    // Adicionar índice para otimizar consultas
    await queryInterface.addIndex('DigitalConfirmations', ['geocodingStatus'], {
      name: 'digital_confirmations_geocoding_status_idx'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex('DigitalConfirmations', 'digital_confirmations_geocoding_status_idx');
    await queryInterface.removeColumn('DigitalConfirmations', 'geocodingStatus');
    await queryInterface.removeColumn('DigitalConfirmations', 'geocodingDate');
    await queryInterface.removeColumn('DigitalConfirmations', 'geocodedAddress');
  }
};
