const { User, Company, Unit } = require('../src/models');

async function migrateAddDefaultUnits() {
  try {
    console.log('🚀 Iniciando migração para adicionar unidades padrão...');

    // Buscar todas as empresas que não têm unidades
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

    console.log(`📊 Encontradas ${companies.length} empresas no sistema`);

    let migratedCount = 0;

    for (const company of companies) {
      // Se a empresa não tem unidades, criar uma unidade padrão
      if (!company.units || company.units.length === 0) {
        console.log(`➕ Criando unidade padrão para empresa: ${company.name} (${company.cnpj})`);
        
        await Unit.create({
          name: company.name,
          cnpj: company.cnpj,
          address: '',
          phone: '',
          email: '',
          isMainUnit: true,
          CompanyId: company.id
        });

        migratedCount++;
        console.log(`✅ Unidade criada para ${company.name}`);
      } else {
        console.log(`⏭️ Empresa ${company.name} já possui ${company.units.length} unidade(s)`);
      }
    }

    console.log(`🎉 Migração concluída! ${migratedCount} unidades padrão criadas.`);
    
  } catch (error) {
    console.error('❌ Erro durante a migração:', error);
    throw error;
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  migrateAddDefaultUnits()
    .then(() => {
      console.log('✅ Migração finalizada com sucesso!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro na migração:', error);
      process.exit(1);
    });
}

module.exports = migrateAddDefaultUnits;
