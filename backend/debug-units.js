const { sequelize, User, Company, Unit } = require('./src/models');

async function debugUnits() {
  try {
    await sequelize.authenticate();
    console.log('=== DEBUG UNIDADES ===');
    
    // Buscar todos os usuários com suas empresas e unidades
    const users = await User.findAll({
      where: { type: 'common' },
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
    
    console.log('\n📋 USUÁRIOS E SUAS UNIDADES:');
    for (const user of users) {
      console.log(`\n👤 Usuário: ${user.email}`);
      if (user.Company) {
        console.log(`   🏢 Empresa: ${user.Company.name} (ID: ${user.Company.id})`);
        if (user.Company.units && user.Company.units.length > 0) {
          console.log(`   📍 Unidades (${user.Company.units.length}):`);
          user.Company.units.forEach(unit => {
            console.log(`      - ${unit.name} (CNPJ: ${unit.cnpj}) - CompanyId: ${unit.CompanyId}`);
          });
        } else {
          console.log('   📍 Nenhuma unidade encontrada');
        }
      } else {
        console.log('   ❌ Sem empresa associada');
      }
    }
    
    // Verificar se há unidades órfãs
    console.log('\n🔍 VERIFICANDO UNIDADES ÓRFÃS:');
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
    
    console.log(`\n📊 Total de unidades no sistema: ${allUnits.length}`);
    allUnits.forEach(unit => {
      console.log(`   - ${unit.name} (CNPJ: ${unit.cnpj})`);
      console.log(`     CompanyId: ${unit.CompanyId}`);
      if (unit.company) {
        console.log(`     Empresa: ${unit.company.name}`);
        console.log(`     Usuário: ${unit.company.User?.email || 'N/A'}`);
      } else {
        console.log(`     ❌ SEM EMPRESA ASSOCIADA!`);
      }
      console.log('');
    });
    
  } catch (error) {
    console.error('Erro:', error);
  } finally {
    await sequelize.close();
  }
}

debugUnits();
