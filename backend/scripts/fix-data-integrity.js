const { Employee, Company, User, Unit } = require('../src/models');

const fixDataIntegrity = async () => {
  try {
    console.log('🔧 INICIANDO CORREÇÃO DE INTEGRIDADE DOS DADOS...');
    
    // 1. Verificar usuário master
    const masterUser = await User.findOne({ 
      where: { email: 'admin@ssesmt.com' },
      include: [{ model: Company }]
    });
    
    if (!masterUser) {
      console.error('❌ Usuário master não encontrado!');
      return;
    }
    
    console.log(`✅ Master User: ${masterUser.email}`);
    console.log(`✅ Company: ${masterUser.Company?.name || 'SEM COMPANY'}`);
    
    if (!masterUser.Company) {
      console.error('❌ Master user sem company associada!');
      return;
    }
    
    // 2. Verificar employees órfãos
    const allEmployees = await Employee.findAll();
    const orphanEmployees = allEmployees.filter(emp => !emp.CompanyId);
    
    console.log(`📊 Total Employees: ${allEmployees.length}`);
    console.log(`🚨 Employees órfãos: ${orphanEmployees.length}`);
    
    // 3. Corrigir employees órfãos
    if (orphanEmployees.length > 0) {
      console.log('🔧 Corrigindo employees órfãos...');
      for (const emp of orphanEmployees) {
        await emp.update({ CompanyId: masterUser.Company.id });
        console.log(`   ✅ ${emp.name} vinculado à ${masterUser.Company.name}`);
      }
    }
    
    // 4. Verificar unidades
    const units = await Unit.findAll({
      where: { CompanyId: masterUser.Company.id }
    });
    
    console.log(`🏢 Units da empresa: ${units.length}`);
    
    // 5. Criar unidade principal se não existir
    if (units.length === 0) {
      console.log('🔧 Criando unidade principal...');

      // Gerar CNPJ único para a unidade
      const uniqueCnpj = masterUser.Company.cnpj + '0001';

      const mainUnit = await Unit.create({
        name: 'Unidade Principal',
        cnpj: uniqueCnpj,
        address: 'Endereço não informado',
        status: 'ativo',
        isMainUnit: true,
        CompanyId: masterUser.Company.id
      });
      console.log(`   ✅ Unidade criada: ${mainUnit.name}`);
      
      // Vincular employees à unidade
      const companyEmployees = await Employee.findAll({
        where: { CompanyId: masterUser.Company.id }
      });
      
      for (const emp of companyEmployees) {
        if (!emp.UnitId) {
          await emp.update({ UnitId: mainUnit.id });
          console.log(`   ✅ ${emp.name} vinculado à unidade principal`);
        }
      }
    }
    
    // 6. Verificação final
    const finalEmployees = await Employee.findAll({
      where: { CompanyId: masterUser.Company.id },
      include: [{ model: Company }]
    });
    
    console.log(`\n✅ CORREÇÃO CONCLUÍDA!`);
    console.log(`📊 Employees vinculados à empresa: ${finalEmployees.length}`);
    
  } catch (error) {
    console.error('❌ Erro na correção:', error.message);
  }
};

// Execute if run directly
if (require.main === module) {
  fixDataIntegrity()
    .then(() => {
      console.log('🎉 Correção finalizada com sucesso!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro:', error);
      process.exit(1);
    });
}

module.exports = { fixDataIntegrity };
