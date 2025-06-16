const { Unit, Company, Employee } = require('./src/models');

async function fixUnits() {
  try {
    console.log('🔧 Iniciando correção das unidades...');
    
    // ID da empresa do usuário behringer
    const companyId = 'd12521b1-a712-42a3-a132-ed29a24495e1';
    
    // IDs das unidades que devem ser associadas à empresa
    const unitIds = [
      'd87770bf-1005-4b67-bf70-2a65b792b906', // Behringer
      'e4863f47-4861-4116-b8f3-49740a9f46d3', // Loja 10 - Centro
      '0ecd592b-6662-4e1d-986e-4eb2e8447a6b', // Renner - Parangaba
      '2bbed866-fad1-41c8-b504-2f4aa2e88027', // Renner - Rodolfo Teófilo
      '366a580d-db08-4158-b788-63259c9eedf8'  // Renner - Lago Jacarey
    ];
    
    // Atualizar unidades
    const [updatedCount] = await Unit.update(
      { CompanyId: companyId },
      { where: { id: unitIds } }
    );
    
    console.log(`✅ ${updatedCount} unidades atualizadas`);
    
    // Verificar resultado
    const units = await Unit.findAll({
      where: { CompanyId: companyId },
      attributes: ['id', 'name', 'cnpj']
    });
    
    console.log('📋 Unidades da empresa:');
    units.forEach(unit => {
      console.log(`  - ${unit.name} (${unit.cnpj})`);
    });
    
    // Também corrigir funcionários órfãos usando SQL direto
    console.log('\n🔧 Corrigindo funcionários...');

    const { sequelize } = require('./src/models');

    const [employeeResult] = await sequelize.query(`
      UPDATE "Employees"
      SET "CompanyId" = ?
      WHERE "UnitId" IN (
        SELECT id FROM "Units" WHERE "CompanyId" = ?
      ) AND "CompanyId" IS NULL
    `, {
      replacements: [companyId, companyId]
    });

    console.log(`✅ ${employeeResult} funcionários associados à empresa`);
    
    console.log('\n🎉 Correção concluída!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Erro:', error);
    process.exit(1);
  }
}

fixUnits();
