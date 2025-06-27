'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Alterar o campo numero_ca para VARCHAR(100)
    await queryInterface.changeColumn('caepi_certificados', 'numero_ca', {
      type: Sequelize.STRING(100),
      allowNull: false,
      unique: true,
      comment: 'Número do Certificado de Aprovação'
    });
  },

  down: async (queryInterface, Sequelize) => {
    // Reverter para VARCHAR(20) se necessário
    await queryInterface.changeColumn('caepi_certificados', 'numero_ca', {
      type: Sequelize.STRING(20),
      allowNull: false,
      unique: true,
      comment: 'Número do Certificado de Aprovação'
    });
  }
};
