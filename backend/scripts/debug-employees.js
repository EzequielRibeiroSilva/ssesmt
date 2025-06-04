const { User, Company, Unit, Employee } = require('../src/models');

async function debugEmployees() {
  try {
    console.log('🔍 Investigando dados de funcionários...\n');

    // Buscar todos os funcionários
    const allEmployees = await Employee.findAll({
      include: [
        {
          model: Company,
          include: [
            {
              model: User,
              attributes: ['email']
            }
          ]
        },
        {
          model: Unit,
          as: 'unit',
          required: false
        }
      ],
      order: [['createdAt', 'ASC']]
    });

    console.log(`📊 Total de funcionários no banco: ${allEmployees.length}\n`);

    if (allEmployees.length === 0) {
      console.log('❌ Nenhum funcionário encontrado no banco de dados');
      return;
    }

    // Listar todos os funcionários
    console.log('📋 TODOS OS FUNCIONÁRIOS:');
    allEmployees.forEach((employee, index) => {
      console.log(`${index + 1}. ${employee.name}`);
      console.log(`   ID: ${employee.id}`);
      console.log(`   Matrícula: ${employee.matricula}`);
      console.log(`   Status: ${employee.status}`);
      console.log(`   CompanyId: ${employee.CompanyId}`);
      console.log(`   UnitId: ${employee.UnitId}`);
      console.log(`   Company: ${employee.Company ? employee.Company.name : 'NULL'}`);
      console.log(`   User: ${employee.Company?.User?.email || 'NULL'}`);
      console.log(`   Unit: ${employee.unit ? employee.unit.name : 'NULL'}`);
      console.log('');
    });

    // Verificar especificamente funcionários da empresa behringer
    console.log('🔍 FUNCIONÁRIOS DA EMPRESA BEHRINGER:');
    const behringerUser = await User.findOne({
      where: { email: 'behringer@example.com' }
    });

    if (!behringerUser) {
      console.log('❌ Usuário behringer não encontrado');
      return;
    }

    const behringerCompany = await Company.findOne({
      where: { UserId: behringerUser.id }
    });

    if (!behringerCompany) {
      console.log('❌ Empresa do behringer não encontrada');
      return;
    }

    console.log(`   Company ID: ${behringerCompany.id}`);

    const behringerEmployees = await Employee.findAll({
      where: { CompanyId: behringerCompany.id },
      include: [
        {
          model: Unit,
          as: 'unit',
          required: false
        }
      ]
    });

    console.log(`   Funcionários encontrados: ${behringerEmployees.length}`);
    behringerEmployees.forEach((employee, index) => {
      console.log(`     ${index + 1}. ${employee.name}`);
      console.log(`        ID: ${employee.id}`);
      console.log(`        UnitId: ${employee.UnitId}`);
      console.log(`        Unit: ${employee.unit ? employee.unit.name : 'NULL'}`);
    });

    // Verificar unidades da empresa behringer
    console.log('\n🏢 UNIDADES DA EMPRESA BEHRINGER:');
    const behringerUnits = await Unit.findAll({
      where: { CompanyId: behringerCompany.id }
    });

    behringerUnits.forEach((unit, index) => {
      console.log(`   ${index + 1}. ${unit.name} (ID: ${unit.id})`);
    });

  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  debugEmployees()
    .then(() => {
      console.log('\n✅ Debug finalizado!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro no debug:', error);
      process.exit(1);
    });
}

module.exports = debugEmployees;
