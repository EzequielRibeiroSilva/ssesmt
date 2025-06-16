const { User, Company, Unit, Employee, Equipment, EquipmentDelivery } = require('../src/models');

/**
 * SCRIPT DE EMERGÊNCIA PARA CORREÇÃO COMPLETA DO SISTEMA SSESMT
 * 
 * Este script corrige todos os problemas identificados:
 * 1. Inconsistências de unidades vs unitLimit
 * 2. Múltiplas unidades matriz
 * 3. Isolamento de dados por empresa
 * 4. Limpeza de dados órfãos
 */

async function emergencyFixDataIntegrity() {
  try {
    console.log('🚨 INICIANDO CORREÇÃO EMERGENCIAL DO SISTEMA SSESMT');
    console.log('=' .repeat(60));
    
    // 1. ANÁLISE INICIAL
    console.log('\n📊 1. ANÁLISE INICIAL DOS DADOS');
    
    const allUsers = await User.findAll({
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
    
    console.log(`👥 Total de usuários: ${allUsers.length}`);
    
    for (const user of allUsers) {
      const unitsCount = user.Company?.units?.length || 0;
      const unitLimit = user.unitLimit || 1;
      
      console.log(`   ${user.email}: ${unitsCount} unidades (limite: ${unitLimit})`);
      
      if (unitsCount > unitLimit) {
        console.log(`   ⚠️  PROBLEMA: Usuário excede limite de unidades!`);
      }
    }
    
    // 2. CORREÇÃO DO USUÁRIO BEHRINGER
    console.log('\n🔧 2. CORRIGINDO USUÁRIO BEHRINGER');
    
    const behringerUser = await User.findOne({
      where: { email: 'behringer@example.com' },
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
    
    if (behringerUser && behringerUser.Company) {
      const company = behringerUser.Company;
      const units = company.units || [];
      
      console.log(`   Empresa: ${company.name}`);
      console.log(`   Unidades atuais: ${units.length}`);
      
      if (units.length > 1) {
        console.log('   🔧 Corrigindo múltiplas unidades...');
        
        // Encontrar a unidade matriz principal
        let mainUnit = units.find(u => u.isMainUnit && u.cnpj === company.cnpj);
        
        if (!mainUnit) {
          // Se não há unidade matriz com CNPJ da empresa, usar a primeira matriz
          mainUnit = units.find(u => u.isMainUnit);
        }
        
        if (!mainUnit) {
          // Se não há unidade matriz, usar a primeira
          mainUnit = units[0];
          await mainUnit.update({ isMainUnit: true });
        }
        
        console.log(`   ✅ Unidade principal: ${mainUnit.name}`);
        
        // Migrar todos os funcionários para a unidade principal
        const employeesToMigrate = await Employee.findAll({
          where: { CompanyId: company.id }
        });
        
        for (const employee of employeesToMigrate) {
          if (employee.UnitId !== mainUnit.id) {
            await employee.update({ UnitId: mainUnit.id });
            console.log(`   📋 Funcionário ${employee.name} migrado para unidade principal`);
          }
        }
        
        // Remover unidades extras
        const unitsToRemove = units.filter(u => u.id !== mainUnit.id);
        
        for (const unit of unitsToRemove) {
          console.log(`   🗑️  Removendo unidade extra: ${unit.name}`);
          await unit.destroy();
        }
        
        // Atualizar usuário para conta simples
        await behringerUser.update({
          accountType: 'simple',
          unitLimit: 1
        });
        
        console.log('   ✅ Usuário behringer corrigido para conta simples');
      }
    }
    
    // 3. VERIFICAR ISOLAMENTO DE DADOS
    console.log('\n🔒 3. VERIFICANDO ISOLAMENTO DE DADOS');
    
    // Verificar se há equipamentos órfãos
    const orphanEquipments = await Equipment.findAll({
      where: { CompanyId: null }
    });
    
    if (orphanEquipments.length > 0) {
      console.log(`   ⚠️  Encontrados ${orphanEquipments.length} equipamentos órfãos`);
      
      // Associar equipamentos órfãos à primeira empresa
      const firstCompany = await Company.findOne();
      if (firstCompany) {
        for (const equipment of orphanEquipments) {
          await equipment.update({ CompanyId: firstCompany.id });
          console.log(`   🔧 Equipamento ${equipment.description} associado à ${firstCompany.name}`);
        }
      }
    }
    
    // Verificar se há funcionários órfãos
    const orphanEmployees = await Employee.findAll({
      where: { CompanyId: null }
    });
    
    if (orphanEmployees.length > 0) {
      console.log(`   ⚠️  Encontrados ${orphanEmployees.length} funcionários órfãos`);
      
      // Associar funcionários órfãos à primeira empresa
      const firstCompany = await Company.findOne();
      if (firstCompany) {
        const firstUnit = await Unit.findOne({ where: { CompanyId: firstCompany.id } });
        
        for (const employee of orphanEmployees) {
          await employee.update({ 
            CompanyId: firstCompany.id,
            UnitId: firstUnit?.id || null
          });
          console.log(`   🔧 Funcionário ${employee.name} associado à ${firstCompany.name}`);
        }
      }
    }
    
    // 4. VERIFICAÇÃO FINAL
    console.log('\n✅ 4. VERIFICAÇÃO FINAL');
    
    const finalUsers = await User.findAll({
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
    
    let allCorrect = true;
    
    for (const user of finalUsers) {
      const unitsCount = user.Company?.units?.length || 0;
      const unitLimit = user.unitLimit || 1;
      
      console.log(`   ${user.email}: ${unitsCount} unidades (limite: ${unitLimit})`);
      
      if (unitsCount > unitLimit) {
        console.log(`   ❌ AINDA HÁ PROBLEMA: Usuário excede limite!`);
        allCorrect = false;
      } else {
        console.log(`   ✅ OK`);
      }
    }
    
    // Verificar equipamentos órfãos
    const finalOrphanEquipments = await Equipment.findAll({
      where: { CompanyId: null }
    });
    
    const finalOrphanEmployees = await Employee.findAll({
      where: { CompanyId: null }
    });
    
    console.log(`\n📊 ESTATÍSTICAS FINAIS:`);
    console.log(`   Equipamentos órfãos: ${finalOrphanEquipments.length}`);
    console.log(`   Funcionários órfãos: ${finalOrphanEmployees.length}`);
    
    if (allCorrect && finalOrphanEquipments.length === 0 && finalOrphanEmployees.length === 0) {
      console.log('\n🎉 SISTEMA CORRIGIDO COM SUCESSO!');
      console.log('✅ Todos os dados estão consistentes');
      console.log('✅ Isolamento de dados por empresa garantido');
      console.log('✅ Limites de unidades respeitados');
    } else {
      console.log('\n⚠️  AINDA HÁ PROBLEMAS QUE PRECISAM SER CORRIGIDOS MANUALMENTE');
    }
    
  } catch (error) {
    console.error('❌ ERRO DURANTE A CORREÇÃO:', error);
    throw error;
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  emergencyFixDataIntegrity()
    .then(() => {
      console.log('\n🏁 CORREÇÃO EMERGENCIAL FINALIZADA');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 FALHA NA CORREÇÃO EMERGENCIAL:', error);
      process.exit(1);
    });
}

module.exports = emergencyFixDataIntegrity;
