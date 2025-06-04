const { User, Company, Unit } = require('../src/models');

async function checkExistingUnits() {
  try {
    console.log('🔍 Verificando unidades existentes no banco...\n');

    // Buscar TODAS as unidades no banco
    const allUnits = await Unit.findAll({
      include: [
        {
          model: Company,
          as: 'company',
          include: [
            {
              model: User,
              attributes: ['id', 'email', 'type']
            }
          ]
        }
      ],
      order: [['createdAt', 'ASC']]
    });

    console.log(`📊 Total de unidades no banco: ${allUnits.length}\n`);

    if (allUnits.length === 0) {
      console.log('❌ Nenhuma unidade encontrada no banco de dados');
      return;
    }

    // Primeiro, vamos listar todas as unidades
    console.log('📋 TODAS AS UNIDADES:');
    allUnits.forEach((unit, index) => {
      console.log(`${index + 1}. ${unit.name}`);
      console.log(`   ID: ${unit.id}`);
      console.log(`   CNPJ: ${unit.cnpj}`);
      console.log(`   Matriz: ${unit.isMainUnit ? 'Sim' : 'Não'}`);
      console.log(`   Status: ${unit.status}`);
      console.log(`   CompanyId: ${unit.CompanyId}`);
      console.log(`   Company: ${unit.company ? unit.company.name : 'NULL'}`);
      console.log(`   User: ${unit.company?.User?.email || 'NULL'}`);
      console.log('');
    });

    // Agrupar por empresa (apenas unidades com empresa válida)
    const unitsByCompany = {};
    allUnits.forEach(unit => {
      if (unit.company && unit.company.id) {
        const companyId = unit.company.id;
        if (!unitsByCompany[companyId]) {
          unitsByCompany[companyId] = {
            company: unit.company,
            units: []
          };
        }
        unitsByCompany[companyId].units.push(unit);
      }
    });

    // Exibir dados organizados
    Object.values(unitsByCompany).forEach((group, index) => {
      console.log(`🏢 EMPRESA ${index + 1}:`);
      console.log(`   Nome: ${group.company.name}`);
      console.log(`   CNPJ: ${group.company.cnpj}`);
      console.log(`   Usuário: ${group.company.User?.email || 'N/A'}`);
      console.log(`   ID: ${group.company.id}`);
      console.log(`   Unidades (${group.units.length}):`);
      
      group.units.forEach((unit, unitIndex) => {
        console.log(`     ${unitIndex + 1}. ${unit.name}`);
        console.log(`        ID: ${unit.id}`);
        console.log(`        CNPJ: ${unit.cnpj}`);
        console.log(`        Matriz: ${unit.isMainUnit ? 'Sim' : 'Não'}`);
        console.log(`        Status: ${unit.status}`);
        console.log(`        CompanyId: ${unit.CompanyId}`);
      });
      console.log('');
    });

    // Verificar especificamente o usuário behringer
    console.log('🔍 VERIFICAÇÃO ESPECÍFICA - behringer@example.com:');
    const behringerUser = await User.findOne({
      where: { email: 'behringer@example.com' }
    });

    if (!behringerUser) {
      console.log('❌ Usuário behringer não encontrado');
      return;
    }

    console.log(`   User ID: ${behringerUser.id}`);

    const behringerCompany = await Company.findOne({
      where: { UserId: behringerUser.id }
    });

    if (!behringerCompany) {
      console.log('❌ Empresa do behringer não encontrada');
      return;
    }

    console.log(`   Company ID: ${behringerCompany.id}`);
    console.log(`   Company Name: ${behringerCompany.name}`);

    const behringerUnits = await Unit.findAll({
      where: { CompanyId: behringerCompany.id }
    });

    console.log(`   Unidades encontradas: ${behringerUnits.length}`);
    behringerUnits.forEach((unit, index) => {
      console.log(`     ${index + 1}. ${unit.name} (${unit.cnpj}) - Matriz: ${unit.isMainUnit}`);
    });

  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  checkExistingUnits()
    .then(() => {
      console.log('\n✅ Verificação finalizada!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro na verificação:', error);
      process.exit(1);
    });
}

module.exports = checkExistingUnits;
