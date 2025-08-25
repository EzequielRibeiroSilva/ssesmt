const { sequelize, User } = require('../models');

/**
 * Script para adicionar campos accountType e unitLimit na tabela Users
 */

async function migrateUserAccountTypes() {
  try {
    console.log('🚀 Iniciando migração para tipos de conta de usuário...');

    // Adicionar coluna accountType se não existir
    try {
      await sequelize.query(`
        ALTER TABLE "Users" 
        ADD COLUMN IF NOT EXISTS "accountType" VARCHAR(10) 
        NOT NULL DEFAULT 'simple' 
        CHECK ("accountType" IN ('simple', 'multi'));
      `);
      console.log('✅ Coluna accountType adicionada');
    } catch (error) {
      console.log('ℹ️  Coluna accountType já existe');
    }

    // Adicionar coluna unitLimit se não existir
    try {
      await sequelize.query(`
        ALTER TABLE "Users" 
        ADD COLUMN IF NOT EXISTS "unitLimit" INTEGER 
        NOT NULL DEFAULT 1;
      `);
      console.log('✅ Coluna unitLimit adicionada');
    } catch (error) {
      console.log('ℹ️  Coluna unitLimit já existe');
    }

    // Atualizar usuários existentes
    const users = await User.findAll();
    console.log(`📊 Encontrados ${users.length} usuários para atualizar`);

    for (const user of users) {
      // Definir tipo de conta baseado no tipo de usuário
      let accountType = 'simple';
      let unitLimit = 1;

      // Se for master, dar conta multi com limite alto
      if (user.type === 'master') {
        accountType = 'multi';
        unitLimit = 50;
      }

      // Atualizar apenas se os campos estão vazios/padrão
      if (!user.accountType || user.accountType === 'simple') {
        await User.update(
          { 
            accountType: accountType,
            unitLimit: unitLimit 
          },
          { 
            where: { id: user.id },
            individualHooks: false // Evitar hash da senha
          }
        );

        console.log(`   ✅ Usuário ${user.email}: ${accountType} (${unitLimit} unidades)`);
      }
    }

    // Estatísticas finais
    const [simpleUsers] = await sequelize.query(`
      SELECT COUNT(*) as count FROM "Users" WHERE "accountType" = 'simple'
    `);
    
    const [multiUsers] = await sequelize.query(`
      SELECT COUNT(*) as count FROM "Users" WHERE "accountType" = 'multi'
    `);

    console.log('\n🎉 Migração de tipos de conta concluída!');
    console.log('\n📋 Resumo:');
    console.log(`   🏪 Contas simples: ${simpleUsers[0].count}`);
    console.log(`   🏢 Contas multi: ${multiUsers[0].count}`);

  } catch (error) {
    console.error('❌ Erro durante a migração:', error);
    throw error;
  }
}

// Executar migração se o script for chamado diretamente
if (require.main === module) {
  migrateUserAccountTypes()
    .then(() => {
      console.log('🎉 Migração de tipos de conta finalizada');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Falha na migração:', error);
      process.exit(1);
    });
}

module.exports = {
  migrateUserAccountTypes
};
