'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔧 Criando função "Geral" para cada empresa e migrando colaboradores...');

      // Buscar todas as empresas
      const companies = await queryInterface.sequelize.query(
        'SELECT id, name FROM "Companies" WHERE status = \'ativo\'',
        { 
          type: Sequelize.QueryTypes.SELECT,
          transaction 
        }
      );

      console.log(`📊 Encontradas ${companies.length} empresas ativas`);

      for (const company of companies) {
        console.log(`🏢 Processando empresa: ${company.name} (${company.id})`);

        // Verificar se já existe função "Geral" para esta empresa
        const existingFunction = await queryInterface.sequelize.query(
          'SELECT id FROM "Functions" WHERE name = \'Geral\' AND "companyId" = :companyId',
          {
            type: Sequelize.QueryTypes.SELECT,
            replacements: { companyId: company.id },
            transaction
          }
        );

        let generalFunctionId;

        if (existingFunction.length > 0) {
          generalFunctionId = existingFunction[0].id;
          console.log(`✅ Função "Geral" já existe para empresa ${company.name}`);
        } else {
          // Criar função "Geral" para esta empresa
          const functionId = await queryInterface.sequelize.query(
            `INSERT INTO "Functions" (
              id, name, description, "riskLevel", "isActive", "companyId", 
              "createdAt", "updatedAt"
            ) VALUES (
              gen_random_uuid(), 'Geral', 
              'Função padrão para colaboradores sem função específica definida', 
              'médio', true, :companyId, NOW(), NOW()
            ) RETURNING id`,
            {
              type: Sequelize.QueryTypes.INSERT,
              replacements: { companyId: company.id },
              transaction
            }
          );

          generalFunctionId = functionId[0][0].id;
          console.log(`✅ Função "Geral" criada para empresa ${company.name}`);
        }

        // Buscar colaboradores sem função desta empresa
        const employeesWithoutFunction = await queryInterface.sequelize.query(
          'SELECT id, name FROM "Employees" WHERE "CompanyId" = :companyId AND "functionId" IS NULL',
          {
            type: Sequelize.QueryTypes.SELECT,
            replacements: { companyId: company.id },
            transaction
          }
        );

        if (employeesWithoutFunction.length > 0) {
          console.log(`👥 Migrando ${employeesWithoutFunction.length} colaboradores para função "Geral"`);

          // Atualizar colaboradores para usar a função "Geral"
          await queryInterface.sequelize.query(
            'UPDATE "Employees" SET "functionId" = :functionId, "updatedAt" = NOW() WHERE "CompanyId" = :companyId AND "functionId" IS NULL',
            {
              type: Sequelize.QueryTypes.UPDATE,
              replacements: { 
                functionId: generalFunctionId,
                companyId: company.id 
              },
              transaction
            }
          );

          console.log(`✅ ${employeesWithoutFunction.length} colaboradores migrados com sucesso`);
        } else {
          console.log(`ℹ️  Nenhum colaborador sem função encontrado para empresa ${company.name}`);
        }
      }

      console.log('✅ Migração concluída com sucesso!');
      await transaction.commit();
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro na migração:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      console.log('🔄 Revertendo migração da função "Geral"...');

      // Remover vínculo de função dos colaboradores que estão na função "Geral"
      await queryInterface.sequelize.query(
        `UPDATE "Employees" 
         SET "functionId" = NULL, "updatedAt" = NOW() 
         WHERE "functionId" IN (
           SELECT id FROM "Functions" WHERE name = 'Geral'
         )`,
        {
          type: Sequelize.QueryTypes.UPDATE,
          transaction
        }
      );

      // Remover funções "Geral"
      await queryInterface.sequelize.query(
        'DELETE FROM "Functions" WHERE name = \'Geral\'',
        {
          type: Sequelize.QueryTypes.DELETE,
          transaction
        }
      );

      console.log('✅ Migração revertida com sucesso!');
      await transaction.commit();
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao reverter migração:', error);
      throw error;
    }
  }
};
