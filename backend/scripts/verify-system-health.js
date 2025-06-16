const { User, Company, Unit, Employee, Equipment } = require('../src/models');

/**
 * Script para verificar a saúde geral do sistema SSESMT
 * Verifica isolamento de dados, consistência e integridade
 */

async function verifySystemHealth() {
  try {
    console.log('🏥 VERIFICAÇÃO DE SAÚDE DO SISTEMA SSESMT');
    console.log('=' .repeat(50));
    
    // 1. VERIFICAR USUÁRIOS E EMPRESAS
    console.log('\n👥 1. USUÁRIOS E EMPRESAS');
    
    const users = await User.findAll({
      include: [
        {
          model: Company,
          include: [
            {
              model: Unit,
              as: 'units'
            }
          ]
        }
      ]
    });
    
    console.log(`   Total de usuários: ${users.length}`);
    
    let healthScore = 100;
    let issues = [];
    
    for (const user of users) {
      const unitsCount = user.Company?.units?.length || 0;
      const unitLimit = user.unitLimit || 1;
      
      console.log(`   ${user.email}:`);
      console.log(`     Tipo: ${user.type}`);
      console.log(`     Conta: ${user.accountType}`);
      console.log(`     Unidades: ${unitsCount}/${unitLimit}`);
      console.log(`     Empresa: ${user.Company?.name || 'SEM EMPRESA'}`);
      
      // Verificações
      if (!user.Company) {
        issues.push(`❌ ${user.email}: Usuário sem empresa`);
        healthScore -= 20;
      }
      
      if (unitsCount > unitLimit) {
        issues.push(`❌ ${user.email}: Excede limite de unidades (${unitsCount}/${unitLimit})`);
        healthScore -= 15;
      }
      
      if (user.accountType === 'simple' && unitsCount > 1) {
        issues.push(`❌ ${user.email}: Conta simples com múltiplas unidades`);
        healthScore -= 10;
      }
      
      if (user.accountType === 'multi' && unitLimit === 1) {
        issues.push(`⚠️ ${user.email}: Conta multi com limite de 1 unidade`);
        healthScore -= 5;
      }
    }
    
    // 2. VERIFICAR ISOLAMENTO DE DADOS
    console.log('\n🔒 2. ISOLAMENTO DE DADOS');
    
    // Equipamentos órfãos
    const orphanEquipments = await Equipment.findAll({
      where: { CompanyId: null }
    });
    
    console.log(`   Equipamentos órfãos: ${orphanEquipments.length}`);
    if (orphanEquipments.length > 0) {
      issues.push(`❌ ${orphanEquipments.length} equipamentos sem empresa`);
      healthScore -= 10;
    }
    
    // Funcionários órfãos
    const orphanEmployees = await Employee.findAll({
      where: { CompanyId: null }
    });
    
    console.log(`   Funcionários órfãos: ${orphanEmployees.length}`);
    if (orphanEmployees.length > 0) {
      issues.push(`❌ ${orphanEmployees.length} funcionários sem empresa`);
      healthScore -= 10;
    }
    
    // Funcionários sem unidade
    const employeesWithoutUnit = await Employee.findAll({
      where: { UnitId: null }
    });
    
    console.log(`   Funcionários sem unidade: ${employeesWithoutUnit.length}`);
    if (employeesWithoutUnit.length > 0) {
      issues.push(`⚠️ ${employeesWithoutUnit.length} funcionários sem unidade`);
      healthScore -= 5;
    }
    
    // 3. VERIFICAR UNIDADES
    console.log('\n🏢 3. UNIDADES');
    
    const allUnits = await Unit.findAll({
      include: [
        {
          model: Company,
          as: 'company',
          include: [
            {
              model: User,
              attributes: ['email']
            }
          ]
        }
      ]
    });
    
    console.log(`   Total de unidades: ${allUnits.length}`);
    
    // Verificar unidades matriz
    const companiesWithMultipleMainUnits = {};
    
    for (const unit of allUnits) {
      if (unit.isMainUnit) {
        const companyId = unit.CompanyId;
        if (!companiesWithMultipleMainUnits[companyId]) {
          companiesWithMultipleMainUnits[companyId] = [];
        }
        companiesWithMultipleMainUnits[companyId].push(unit);
      }
    }
    
    for (const [companyId, mainUnits] of Object.entries(companiesWithMultipleMainUnits)) {
      if (mainUnits.length > 1) {
        const company = mainUnits[0].company;
        const companyName = company?.name || 'Empresa sem nome';
        issues.push(`❌ Empresa ${companyName} tem ${mainUnits.length} unidades matriz`);
        healthScore -= 15;
      }
    }
    
    // 4. VERIFICAR DADOS ESTATÍSTICOS
    console.log('\n📊 4. ESTATÍSTICAS GERAIS');
    
    const totalEmployees = await Employee.count();
    const totalEquipments = await Equipment.count();
    const totalCompanies = await Company.count();
    
    console.log(`   Empresas: ${totalCompanies}`);
    console.log(`   Unidades: ${allUnits.length}`);
    console.log(`   Funcionários: ${totalEmployees}`);
    console.log(`   Equipamentos: ${totalEquipments}`);
    
    // 5. RESULTADO FINAL
    console.log('\n🎯 5. RESULTADO DA VERIFICAÇÃO');
    console.log(`   Pontuação de Saúde: ${healthScore}/100`);
    
    if (issues.length === 0) {
      console.log('   ✅ SISTEMA SAUDÁVEL - Nenhum problema encontrado!');
    } else {
      console.log(`   ⚠️ ${issues.length} problema(s) encontrado(s):`);
      issues.forEach(issue => console.log(`     ${issue}`));
    }
    
    // Classificação da saúde
    let healthStatus;
    if (healthScore >= 90) {
      healthStatus = '🟢 EXCELENTE';
    } else if (healthScore >= 75) {
      healthStatus = '🟡 BOM';
    } else if (healthScore >= 50) {
      healthStatus = '🟠 REGULAR';
    } else {
      healthStatus = '🔴 CRÍTICO';
    }
    
    console.log(`   Status: ${healthStatus}`);
    
    // 6. RECOMENDAÇÕES
    console.log('\n💡 6. RECOMENDAÇÕES');
    
    if (healthScore < 100) {
      console.log('   Para melhorar a saúde do sistema:');
      
      if (orphanEmployees.length > 0 || orphanEquipments.length > 0) {
        console.log('   - Execute o script de correção de integridade');
      }
      
      if (issues.some(i => i.includes('múltiplas unidades'))) {
        console.log('   - Revise as configurações de conta dos usuários');
      }
      
      if (issues.some(i => i.includes('unidades matriz'))) {
        console.log('   - Corrija unidades matriz duplicadas');
      }
    } else {
      console.log('   ✅ Sistema funcionando perfeitamente!');
      console.log('   ✅ Todos os dados estão consistentes');
      console.log('   ✅ Isolamento de dados garantido');
    }
    
    return {
      healthScore,
      issues,
      status: healthStatus,
      stats: {
        users: users.length,
        companies: totalCompanies,
        units: allUnits.length,
        employees: totalEmployees,
        equipments: totalEquipments
      }
    };
    
  } catch (error) {
    console.error('❌ ERRO DURANTE VERIFICAÇÃO:', error);
    throw error;
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  verifySystemHealth()
    .then((result) => {
      console.log('\n🏁 VERIFICAÇÃO CONCLUÍDA');
      process.exit(result.healthScore >= 75 ? 0 : 1);
    })
    .catch((error) => {
      console.error('💥 FALHA NA VERIFICAÇÃO:', error);
      process.exit(1);
    });
}

module.exports = verifySystemHealth;
