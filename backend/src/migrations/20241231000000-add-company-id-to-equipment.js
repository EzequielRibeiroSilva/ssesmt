'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Adicionar coluna CompanyId à tabela Equipment
    await queryInterface.addColumn('Equipment', 'CompanyId', {
      type: Sequelize.UUID,
      allowNull: true, // Temporariamente permitir null para migração
      comment: 'ID da empresa proprietária do EPI'
    });

    // Buscar a primeira empresa para associar EPIs órfãos
    const [companies] = await queryInterface.sequelize.query(
      'SELECT id FROM "Companies" ORDER BY "createdAt" ASC LIMIT 1'
    );

    if (companies.length > 0) {
      const firstCompanyId = companies[0].id;
      
      // Associar todos os EPIs existentes à primeira empresa
      await queryInterface.sequelize.query(
        'UPDATE "Equipment" SET "CompanyId" = :companyId WHERE "CompanyId" IS NULL',
        {
          replacements: { companyId: firstCompanyId }
        }
      );
    }

    // Tornar a coluna obrigatória após a migração
    await queryInterface.changeColumn('Equipment', 'CompanyId', {
      type: Sequelize.UUID,
      allowNull: false,
      comment: 'ID da empresa proprietária do EPI'
    });

    // Adicionar índice para performance
    await queryInterface.addIndex('Equipment', ['CompanyId'], {
      name: 'equipment_company_id_index'
    });
  },

  down: async (queryInterface, Sequelize) => {
    // Remover índice
    await queryInterface.removeIndex('Equipment', 'equipment_company_id_index');
    
    // Remover coluna CompanyId
    await queryInterface.removeColumn('Equipment', 'CompanyId');
  }
};
