const { User, Company, Unit } = require('../src/models');

async function createUnitsForCompanies() {
  try {
    console.log('🚀 Criando unidades para empresas sem unidades...\n');

    // Buscar todas as empresas
    const companies = await Company.findAll({
      include: [
        {
          model: Unit,
          as: 'units',
          required: false
        },
        {
          model: User,
          attributes: ['id', 'email', 'type']
        }
      ]
    });

    console.log(`📊 Encontradas ${companies.length} empresas no sistema\n`);

    let createdCount = 0;

    for (const company of companies) {
      console.log(`🏢 Empresa: ${company.name} (${company.cnpj})`);
      console.log(`   Usuário: ${company.User?.email || 'N/A'}`);
      console.log(`   Unidades atuais: ${company.units?.length || 0}`);

      // Se a empresa não tem unidades, criar uma unidade padrão
      if (!company.units || company.units.length === 0) {
        console.log(`   ➕ Criando unidade padrão...`);
        
        try {
          const newUnit = await Unit.create({
            name: `${company.name} - Matriz`,
            cnpj: company.cnpj,
            address: '',
            phone: '',
            email: '',
            isMainUnit: true,
            status: 'ativo',
            CompanyId: company.id
          });

          createdCount++;
          console.log(`   ✅ Unidade criada: ${newUnit.name} (ID: ${newUnit.id})`);
        } catch (error) {
          console.log(`   ❌ Erro ao criar unidade: ${error.message}`);
        }
      } else {
        console.log(`   ⏭️ Empresa já possui unidades`);
      }
      console.log('');
    }

    console.log(`🎉 Processo concluído! ${createdCount} unidades criadas.`);
    
  } catch (error) {
    console.error('❌ Erro durante o processo:', error);
    throw error;
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  createUnitsForCompanies()
    .then(() => {
      console.log('✅ Processo finalizado com sucesso!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro no processo:', error);
      process.exit(1);
    });
}

module.exports = createUnitsForCompanies;
