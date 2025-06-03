const { sequelize, Company, Unit, Employee } = require('../models');

/**
 * Script de migração para criar unidades principais para empresas existentes
 * e migrar colaboradores para essas unidades
 */

async function migrateToUnits() {
  try {
    console.log('🚀 Iniciando migração para sistema multi-unidades...');

    // Sincronizar modelos (criar tabelas se não existirem)
    await sequelize.sync({ alter: true });
    console.log('✅ Modelos sincronizados com sucesso');

    // Buscar todas as empresas existentes
    const companies = await Company.findAll({
      include: [
        {
          model: Employee,
          as: 'directEmployees', // Colaboradores ligados diretamente à empresa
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

        console.log(`   ✅ ${employeesToMigrate.length} colaboradores migrados para a unidade principal`);
      } else {
        console.log(`   ℹ️  Nenhum colaborador para migrar`);
      }
    }

    console.log('\n🎉 Migração concluída com sucesso!');
    console.log('\n📋 Resumo da migração:');
    
    // Estatísticas finais
    const totalUnits = await Unit.count();
    const totalEmployeesWithUnit = await Employee.count({
      where: { UnitId: { [sequelize.Sequelize.Op.not]: null } }
    });
    const totalEmployeesWithoutUnit = await Employee.count({
      where: { UnitId: null }
    });

    console.log(`   📊 Total de unidades criadas: ${totalUnits}`);
    console.log(`   👥 Colaboradores com unidade: ${totalEmployeesWithUnit}`);
    console.log(`   ⚠️  Colaboradores sem unidade: ${totalEmployeesWithoutUnit}`);

    if (totalEmployeesWithoutUnit > 0) {
      console.log('\n⚠️  ATENÇÃO: Ainda existem colaboradores sem unidade!');
      console.log('   Execute o script novamente ou verifique os dados manualmente.');
    }

  } catch (error) {
    console.error('❌ Erro durante a migração:', error);
    throw error;
  }
}

/**
 * Função para reverter a migração (apenas para desenvolvimento/teste)
 */
async function rollbackMigration() {
  try {
    console.log('🔄 Iniciando rollback da migração...');

    // Remover UnitId de todos os colaboradores
    await Employee.update(
      { UnitId: null },
      { where: {} }
    );

    // Deletar todas as unidades
    await Unit.destroy({ where: {} });

    console.log('✅ Rollback concluído com sucesso!');
  } catch (error) {
    console.error('❌ Erro durante o rollback:', error);
    throw error;
  }
}

// Executar migração se o script for chamado diretamente
if (require.main === module) {
  const command = process.argv[2];

  if (command === 'rollback') {
    rollbackMigration()
      .then(() => {
        console.log('🎉 Rollback finalizado');
        process.exit(0);
      })
      .catch((error) => {
        console.error('💥 Falha no rollback:', error);
        process.exit(1);
      });
  } else {
    migrateToUnits()
      .then(() => {
        console.log('🎉 Migração finalizada');
        process.exit(0);
      })
      .catch((error) => {
        console.error('💥 Falha na migração:', error);
        process.exit(1);
      });
  }
}

module.exports = {
  migrateToUnits,
  rollbackMigration
};
