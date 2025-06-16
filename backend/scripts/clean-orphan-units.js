const { Unit, Company, Employee } = require('../src/models');

/**
 * Script para limpar unidades órfãs (sem empresa associada)
 */

async function cleanOrphanUnits() {
  try {
    console.log('🧹 LIMPANDO UNIDADES ÓRFÃS');
    console.log('=' .repeat(40));
    
    // Buscar unidades órfãs
    const orphanUnits = await Unit.findAll({
      where: { CompanyId: null },
      include: [
        {
          model: Company,
          as: 'company',
          required: false
        }
      ]
    });
    
    console.log(`📊 Encontradas ${orphanUnits.length} unidades órfãs`);
    
    if (orphanUnits.length === 0) {
      console.log('✅ Nenhuma unidade órfã encontrada!');
      return;
    }
    
    for (const unit of orphanUnits) {
      console.log(`\n🗑️  Processando unidade órfã: ${unit.name}`);
      console.log(`   ID: ${unit.id}`);
      console.log(`   CNPJ: ${unit.cnpj}`);
      console.log(`   Matriz: ${unit.isMainUnit ? 'Sim' : 'Não'}`);
      
      // Verificar se há funcionários vinculados a esta unidade
      const employeesInUnit = await Employee.findAll({
        where: { UnitId: unit.id }
      });
      
      if (employeesInUnit.length > 0) {
        console.log(`   ⚠️  ATENÇÃO: ${employeesInUnit.length} funcionários vinculados!`);
        
        // Buscar primeira empresa disponível para migrar funcionários
        const firstCompany = await Company.findOne();
        if (firstCompany) {
          // Buscar primeira unidade da empresa
          const firstValidUnit = await Unit.findOne({
            where: { CompanyId: firstCompany.id }
          });
          
          if (firstValidUnit) {
            console.log(`   🔄 Migrando funcionários para: ${firstValidUnit.name}`);
            
            for (const employee of employeesInUnit) {
              await employee.update({
                UnitId: firstValidUnit.id,
                CompanyId: firstCompany.id
              });
              console.log(`     ✅ ${employee.name} migrado`);
            }
          } else {
            console.log(`   ❌ Não foi possível migrar funcionários - sem unidade válida`);
            continue; // Não remove a unidade se não conseguir migrar funcionários
          }
        }
      }
      
      // Remover a unidade órfã
      await unit.destroy();
      console.log(`   ✅ Unidade órfã removida: ${unit.name}`);
    }
    
    // Verificação final
    const remainingOrphans = await Unit.findAll({
      where: { CompanyId: null }
    });
    
    console.log(`\n📊 RESULTADO FINAL:`);
    console.log(`   Unidades órfãs removidas: ${orphanUnits.length - remainingOrphans.length}`);
    console.log(`   Unidades órfãs restantes: ${remainingOrphans.length}`);
    
    if (remainingOrphans.length === 0) {
      console.log('🎉 LIMPEZA CONCLUÍDA COM SUCESSO!');
    } else {
      console.log('⚠️  Ainda há unidades órfãs que precisam de atenção manual');
    }
    
  } catch (error) {
    console.error('❌ ERRO DURANTE LIMPEZA:', error);
    throw error;
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  cleanOrphanUnits()
    .then(() => {
      console.log('\n🏁 LIMPEZA FINALIZADA');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 FALHA NA LIMPEZA:', error);
      process.exit(1);
    });
}

module.exports = cleanOrphanUnits;
