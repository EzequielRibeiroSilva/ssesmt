'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Renomear coluna tiposASOAplicaveis para tiposASO em PCMSOSectorExams
    await queryInterface.renameColumn('PCMSOSectorExams', 'tiposASOAplicaveis', 'tiposASO');
    
    // Renomear coluna tiposASOAplicaveis para tiposASO em PCMSOFunctionExams
    await queryInterface.renameColumn('PCMSOFunctionExams', 'tiposASOAplicaveis', 'tiposASO');
    
    // Alterar tipo da coluna para JSONB em PCMSOSectorExams
    await queryInterface.changeColumn('PCMSOSectorExams', 'tiposASO', {
      type: Sequelize.JSONB,
      allowNull: false,
      defaultValue: ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional']
    });
    
    // Alterar tipo da coluna para JSONB em PCMSOFunctionExams
    await queryInterface.changeColumn('PCMSOFunctionExams', 'tiposASO', {
      type: Sequelize.JSONB,
      allowNull: false,
      defaultValue: ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional']
    });
  },

  async down(queryInterface, Sequelize) {
    // Reverter tipo da coluna para TEXT em PCMSOSectorExams
    await queryInterface.changeColumn('PCMSOSectorExams', 'tiposASO', {
      type: Sequelize.TEXT,
      allowNull: true,
      defaultValue: null
    });
    
    // Reverter tipo da coluna para TEXT em PCMSOFunctionExams
    await queryInterface.changeColumn('PCMSOFunctionExams', 'tiposASO', {
      type: Sequelize.TEXT,
      allowNull: true,
      defaultValue: null
    });
    
    // Renomear coluna tiposASO de volta para tiposASOAplicaveis em PCMSOSectorExams
    await queryInterface.renameColumn('PCMSOSectorExams', 'tiposASO', 'tiposASOAplicaveis');
    
    // Renomear coluna tiposASO de volta para tiposASOAplicaveis em PCMSOFunctionExams
    await queryInterface.renameColumn('PCMSOFunctionExams', 'tiposASO', 'tiposASOAplicaveis');
  }
};
