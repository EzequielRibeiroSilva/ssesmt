const { sequelize, Company, Unit, Employee } = require('../models');

/**
 * Script de migração simplificada para criar unidades principais 
 * e migrar colaboradores (evita conflitos com EnhancedSignature)
 */

async function migrateToUnitsSimple() {
  try {
    console.log('🚀 Iniciando migração simplificada para sistema multi-unidades...');

    // Sincronizar apenas os modelos necessários
    await Unit.sync({ alter: true });
    console.log('✅ Modelo Unit sincronizado');

    // Adicionar coluna UnitId na tabela Employees se não existir
    try {
      await sequelize.query(`
        ALTER TABLE "Employees" 
        ADD COLUMN IF NOT EXISTS "UnitId" UUID 
        REFERENCES "Units"("id") ON DELETE SET NULL ON UPDATE CASCADE;
      `);
      console.log('✅ Coluna UnitId adicionada à tabela Employees');
    } catch (error) {
      // Log removido por segurança
    }

    // Buscar todas as empresas existentes
    const companies = await Company.findAll({
      include: [
        {
          model: Employee,
          as: 'directEmployees',
          required: false
        }
      ]
    });

    console.log(`📊 Encontradas ${companies.length} empresas para migração`);

    for (const company of companies) {
      console.log(`\n🏢 Processando empresa: ${company.name} (${company.cnpj})`);

      // Verificar se já existe uma unidade principal para esta empresa
      const existingMainUnit = await Unit.findOne({
        where: {
          CompanyId: company.id,
          isMainUnit: true
        }
      });

      let mainUnit;

      if (existingMainUnit) {
        console.log(`   ✅ Unidade principal já existe: ${existingMainUnit.name}`);
        mainUnit = existingMainUnit;
      } else {
        // Criar unidade principal para a empresa
        mainUnit = await Unit.create({
          name: `${company.name} - Matriz`,
          cnpj: company.cnpj,
          address: null,
          phone: null,
          email: null,
          status: 'ativo',
          isMainUnit: true,
          CompanyId: company.id
        });

        console.log(`   ✅ Unidade principal criada: ${mainUnit.name}`);
      }

      // Migrar colaboradores que ainda não têm UnitId
      const employeesToMigrate = await Employee.findAll({
        where: {
          CompanyId: company.id,
          UnitId: null
        }
      });

      if (employeesToMigrate.length > 0) {
        // Atualizar colaboradores para pertencerem à unidade principal
        await Employee.update(
          { UnitId: mainUnit.id },
          {
            where: {
              CompanyId: company.id,
              UnitId: null
            }
          }
        );

        // Log removido por segurança
      } else {
        // Log removido por segurança
      }
    }

    console.log('\n🎉 Migração simplificada concluída com sucesso!');
    // Log removido por segurança
    // Estatísticas finais
    const totalUnits = await Unit.count();
    const totalEmployeesWithUnit = await Employee.count({
      where: { UnitId: { [sequelize.Sequelize.Op.not]: null } }
    });
    const totalEmployeesWithoutUnit = await Employee.count({
      where: { UnitId: null }
    });

    console.log(`   📊 Total de unidades criadas: ${totalUnits}`);
    // Log removido por segurança
    // Log removido por segurança
    if (totalEmployeesWithoutUnit > 0) {
      // Log removido por segurança
      console.log('   Execute o script novamente ou verifique os dados manualmente.');
    }

    // Testar as rotas da API
    console.log('\n🧪 Testando funcionalidade das unidades...');
    
    const testUnit = await Unit.findOne({
      include: [
        {
          model: Employee,
          as: 'employees',
          limit: 1
        }
      ]
    });

    if (testUnit) {
      // Log removido por segurança
    }

  } catch (error) {
    console.error('❌ Erro durante a migração:', error);
    throw error;
  }
}

// Executar migração se o script for chamado diretamente
if (require.main === module) {
  migrateToUnitsSimple()
    .then(() => {
      console.log('🎉 Migração simplificada finalizada');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Falha na migração:', error);
      process.exit(1);
    });
}

module.exports = {
  migrateToUnitsSimple
};
