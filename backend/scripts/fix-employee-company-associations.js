const { User, Company, Unit, Employee } = require('../src/models');

async function fixEmployeeCompanyAssociations() {
  try {
    console.log('🔧 Corrigindo associações entre funcionários e empresas...\n');

    // Buscar todos os funcionários órfãos (sem CompanyId)
    const orphanEmployees = await Employee.findAll({
      where: { CompanyId: null },
      include: [
        {
          model: Unit,
          as: 'unit',
          include: [
            {
              model: Company,
              as: 'company'
            }
          ]
        }
      ]
    });

    console.log(`📊 Funcionários órfãos encontrados: ${orphanEmployees.length}\n`);

    if (orphanEmployees.length === 0) {
      console.log('✅ Nenhum funcionário órfão encontrado!');
      return;
    }

    let fixedCount = 0;

    // Corrigir cada funcionário órfão
    for (const employee of orphanEmployees) {
      console.log(`🔍 Processando funcionário: ${employee.name} (Matrícula: ${employee.matricula})`);

      if (employee.unit && employee.unit.company) {
        const companyId = employee.unit.company.id;
        console.log(`   ✅ Associando com empresa: ${employee.unit.company.name} (ID: ${companyId})`);
        
        await employee.update({
          CompanyId: companyId
        });

        fixedCount++;
        console.log(`   ✅ Funcionário associado com sucesso!`);
      } else {
        console.log(`   ❌ Não foi possível encontrar empresa para este funcionário`);
        console.log(`   Unit: ${employee.unit ? employee.unit.name : 'NULL'}`);
        console.log(`   Company: ${employee.unit?.company ? employee.unit.company.name : 'NULL'}`);
      }
      console.log('');
    }

    console.log(`🎉 Processo concluído! ${fixedCount} funcionários associados.`);

    // Verificar resultado final
    console.log('\n📋 VERIFICAÇÃO FINAL:');
    const updatedEmployees = await Employee.findAll({
      include: [
        {
          model: Company,
          required: false
        },
        {
          model: Unit,
          as: 'unit',
          required: false
        }
      ]
    });

    updatedEmployees.forEach(employee => {
      console.log(`${employee.name} → Company: ${employee.Company ? employee.Company.name : 'SEM EMPRESA'} | Unit: ${employee.unit ? employee.unit.name : 'SEM UNIDADE'}`);
    });

  } catch (error) {
    console.error('❌ Erro durante a correção:', error);
    throw error;
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  fixEmployeeCompanyAssociations()
    .then(() => {
      console.log('\n✅ Correção finalizada com sucesso!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro na correção:', error);
      process.exit(1);
    });
}

module.exports = fixEmployeeCompanyAssociations;
