const { User, Company, Unit } = require('../src/models');

async function fixUnitCompanyAssociations() {
  try {
    console.log('🔧 Corrigindo associações entre unidades e empresas...\n');

    // Buscar todas as unidades órfãs (sem CompanyId)
    const orphanUnits = await Unit.findAll({
      where: { CompanyId: null }
    });

    console.log(`📊 Unidades órfãs encontradas: ${orphanUnits.length}\n`);

    if (orphanUnits.length === 0) {
      console.log('✅ Nenhuma unidade órfã encontrada!');
      return;
    }

    // Buscar todas as empresas
    const companies = await Company.findAll({
      include: [
        {
          model: User,
          attributes: ['id', 'email']
        }
      ]
    });

    console.log(`📊 Empresas encontradas: ${companies.length}\n`);

    // Mapear empresas por CNPJ para facilitar a associação
    const companiesByCnpj = {};
    companies.forEach(company => {
      companiesByCnpj[company.cnpj] = company;
    });

    let fixedCount = 0;

    // Tentar associar cada unidade órfã
    for (const unit of orphanUnits) {
      console.log(`🔍 Processando unidade: ${unit.name} (CNPJ: ${unit.cnpj})`);

      // Estratégia 1: Buscar empresa com CNPJ exato
      let targetCompany = companiesByCnpj[unit.cnpj];

      // Estratégia 2: Se não encontrou, buscar por nome similar
      if (!targetCompany) {
        const unitNameLower = unit.name.toLowerCase();
        targetCompany = companies.find(company => {
          const companyNameLower = company.name.toLowerCase();
          return unitNameLower.includes(companyNameLower.split(' ')[0]) || 
                 companyNameLower.includes(unitNameLower.split(' ')[0]);
        });
      }

      // Estratégia 3: Para casos específicos conhecidos
      if (!targetCompany) {
        if (unit.name.includes('behringer') || unit.cnpj === '72209944273019') {
          targetCompany = companies.find(c => c.name.includes('behringer'));
        } else if (unit.name.includes('Admin') || unit.cnpj === '00000000000000') {
          targetCompany = companies.find(c => c.name.includes('Admin'));
        } else if (unit.name.includes('Teste') || unit.cnpj === '12345678901234') {
          targetCompany = companies.find(c => c.name.includes('Teste'));
        } else if (unit.name.includes('Loja') || unit.name.includes('Centro')) {
          // Para a "Loja 10 - Centro", associar com behringer (assumindo que é uma filial)
          targetCompany = companies.find(c => c.name.includes('behringer'));
        }
      }

      if (targetCompany) {
        console.log(`   ✅ Associando com empresa: ${targetCompany.name} (${targetCompany.User?.email})`);
        
        await unit.update({
          CompanyId: targetCompany.id
        });

        fixedCount++;
        console.log(`   ✅ Unidade associada com sucesso!`);
      } else {
        console.log(`   ❌ Não foi possível encontrar empresa para esta unidade`);
      }
      console.log('');
    }

    console.log(`🎉 Processo concluído! ${fixedCount} unidades associadas.`);

    // Verificar resultado final
    console.log('\n📋 VERIFICAÇÃO FINAL:');
    const updatedUnits = await Unit.findAll({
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

    updatedUnits.forEach(unit => {
      console.log(`${unit.name} → ${unit.company ? unit.company.name : 'SEM EMPRESA'} (${unit.company?.User?.email || 'N/A'})`);
    });

  } catch (error) {
    console.error('❌ Erro durante a correção:', error);
    throw error;
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  fixUnitCompanyAssociations()
    .then(() => {
      console.log('\n✅ Correção finalizada com sucesso!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro na correção:', error);
      process.exit(1);
    });
}

module.exports = fixUnitCompanyAssociations;
