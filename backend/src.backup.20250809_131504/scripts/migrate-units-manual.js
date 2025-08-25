const { sequelize, Company, Unit, Employee } = require('../models');

/**
 * Script de migração manual usando SQL direto
 */

async function migrateToUnitsManual() {
  try {
    console.log('🚀 Iniciando migração manual para sistema multi-unidades...');

    // 1. Criar tabela Units se não existir
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS "Units" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" VARCHAR(255) NOT NULL,
        "cnpj" VARCHAR(255) NOT NULL,
        "address" TEXT,
        "phone" VARCHAR(255),
        "email" VARCHAR(255),
        "status" VARCHAR(10) NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo')),
        "isMainUnit" BOOLEAN NOT NULL DEFAULT false,
        "CompanyId" UUID REFERENCES "Companies"("id") ON DELETE CASCADE,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✅ Tabela Units criada/verificada');

    // 2. Criar índices únicos
    try {
      await sequelize.query(`CREATE UNIQUE INDEX IF NOT EXISTS "units_cnpj_unique" ON "Units" ("cnpj");`);
      await sequelize.query(`CREATE INDEX IF NOT EXISTS "units_company_status" ON "Units" ("CompanyId", "status");`);
      console.log('✅ Índices criados');
    } catch (error) {
      console.log('ℹ️  Índices já existem');
    }

    // 3. Adicionar coluna UnitId na tabela Employees se não existir
    try {
      await sequelize.query(`
        ALTER TABLE "Employees" 
        ADD COLUMN IF NOT EXISTS "UnitId" UUID 
        REFERENCES "Units"("id") ON DELETE SET NULL ON UPDATE CASCADE;
      `);
      console.log('✅ Coluna UnitId adicionada à tabela Employees');
    } catch (error) {
      console.log('ℹ️  Coluna UnitId já existe na tabela Employees');
    }

    // 4. Buscar empresas e criar unidades principais
    const companies = await Company.findAll();
    console.log(`📊 Encontradas ${companies.length} empresas para migração`);

    for (const company of companies) {
      console.log(`\n🏢 Processando empresa: ${company.name} (${company.cnpj})`);

      // Verificar se já existe unidade principal
      const [existingUnits] = await sequelize.query(`
        SELECT * FROM "Units" 
        WHERE "CompanyId" = :companyId AND "isMainUnit" = true
      `, {
        replacements: { companyId: company.id }
      });

      if (existingUnits.length > 0) {
        console.log(`   ✅ Unidade principal já existe: ${existingUnits[0].name}`);
        continue;
      }

      // Criar unidade principal
      const [result] = await sequelize.query(`
        INSERT INTO "Units" ("id", "name", "cnpj", "status", "isMainUnit", "CompanyId", "createdAt", "updatedAt")
        VALUES (gen_random_uuid(), :name, :cnpj, 'ativo', true, :companyId, NOW(), NOW())
        RETURNING "id", "name"
      `, {
        replacements: {
          name: `${company.name} - Matriz`,
          cnpj: company.cnpj,
          companyId: company.id
        }
      });

      const newUnit = result[0];
      console.log(`   ✅ Unidade principal criada: ${newUnit.name}`);

      // Migrar colaboradores para a unidade principal
      const [updateResult] = await sequelize.query(`
        UPDATE "Employees" 
        SET "UnitId" = :unitId, "updatedAt" = NOW()
        WHERE "CompanyId" = :companyId AND "UnitId" IS NULL
      `, {
        replacements: {
          unitId: newUnit.id,
          companyId: company.id
        }
      });

      console.log(`   ✅ ${updateResult.rowCount || 0} colaboradores migrados para a unidade principal`);
    }

    // 5. Estatísticas finais
    const [unitsCount] = await sequelize.query(`SELECT COUNT(*) as count FROM "Units"`);
    const [employeesWithUnit] = await sequelize.query(`SELECT COUNT(*) as count FROM "Employees" WHERE "UnitId" IS NOT NULL`);
    const [employeesWithoutUnit] = await sequelize.query(`SELECT COUNT(*) as count FROM "Employees" WHERE "UnitId" IS NULL`);

    console.log('\n🎉 Migração manual concluída com sucesso!');
    console.log('\n📋 Resumo da migração:');
    console.log(`   📊 Total de unidades: ${unitsCount[0].count}`);
    console.log(`   👥 Colaboradores com unidade: ${employeesWithUnit[0].count}`);
    console.log(`   ⚠️  Colaboradores sem unidade: ${employeesWithoutUnit[0].count}`);

    // 6. Teste de funcionalidade
    console.log('\n🧪 Testando funcionalidade...');
    
    const [testResult] = await sequelize.query(`
      SELECT u."name" as unit_name, u."cnpj", COUNT(e."id") as employee_count
      FROM "Units" u
      LEFT JOIN "Employees" e ON e."UnitId" = u."id"
      GROUP BY u."id", u."name", u."cnpj"
      LIMIT 1
    `);

    if (testResult.length > 0) {
      const test = testResult[0];
      console.log(`   ✅ Teste bem-sucedido: Unidade "${test.unit_name}" (${test.cnpj}) com ${test.employee_count} colaboradores`);
    }

  } catch (error) {
    console.error('❌ Erro durante a migração:', error);
    throw error;
  }
}

// Executar migração se o script for chamado diretamente
if (require.main === module) {
  migrateToUnitsManual()
    .then(() => {
      console.log('🎉 Migração manual finalizada');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Falha na migração:', error);
      process.exit(1);
    });
}

module.exports = {
  migrateToUnitsManual
};
