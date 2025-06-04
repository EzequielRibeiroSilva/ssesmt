const { User, Company, Unit } = require('../src/models');

async function debugUserUnits() {
  try {
    console.log('🔍 Investigando dados de usuários e unidades...\n');

    // Buscar usuário behringer
    const user = await User.findOne({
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

    if (!user) {
      console.log('❌ Usuário behringer@example.com não encontrado');
      return;
    }

    console.log('👤 USUÁRIO:');
    console.log(`  ID: ${user.id}`);
    console.log(`  Email: ${user.email}`);
    console.log(`  Type: ${user.type}`);
    console.log(`  Account Type: ${user.accountType}`);
    console.log(`  Unit Limit: ${user.unitLimit}\n`);

    if (!user.Company) {
      console.log('❌ Usuário não tem empresa associada');
      
      // Buscar empresa órfã
      const orphanCompany = await Company.findOne({
        where: { UserId: user.id }
      });
      
      if (orphanCompany) {
        console.log('🔍 Empresa encontrada com UserId:');
        console.log(`  ID: ${orphanCompany.id}`);
        console.log(`  Name: ${orphanCompany.name}`);
        console.log(`  CNPJ: ${orphanCompany.cnpj}`);
        console.log(`  UserId: ${orphanCompany.UserId}\n`);
        
        // Buscar unidades desta empresa
        const units = await Unit.findAll({
          where: { CompanyId: orphanCompany.id }
        });
        
        console.log(`🏢 UNIDADES DA EMPRESA (${units.length}):`);
        units.forEach((unit, index) => {
          console.log(`  ${index + 1}. ${unit.name}`);
          console.log(`     ID: ${unit.id}`);
          console.log(`     CNPJ: ${unit.cnpj}`);
          console.log(`     Matriz: ${unit.isMainUnit ? 'Sim' : 'Não'}`);
          console.log(`     Status: ${unit.status}`);
        });
      } else {
        console.log('❌ Nenhuma empresa encontrada para este usuário');
      }
      return;
    }

    console.log('🏢 EMPRESA:');
    console.log(`  ID: ${user.Company.id}`);
    console.log(`  Name: ${user.Company.name}`);
    console.log(`  CNPJ: ${user.Company.cnpj}\n`);

    if (!user.Company.units || user.Company.units.length === 0) {
      console.log('❌ Empresa não tem unidades');
      return;
    }

    console.log(`🏢 UNIDADES (${user.Company.units.length}):`);
    user.Company.units.forEach((unit, index) => {
      console.log(`  ${index + 1}. ${unit.name}`);
      console.log(`     ID: ${unit.id}`);
      console.log(`     CNPJ: ${unit.cnpj}`);
      console.log(`     Matriz: ${unit.isMainUnit ? 'Sim' : 'Não'}`);
      console.log(`     Status: ${unit.status}`);
    });

  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  debugUserUnits()
    .then(() => {
      console.log('\n✅ Debug finalizado!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro no debug:', error);
      process.exit(1);
    });
}

module.exports = debugUserUnits;
