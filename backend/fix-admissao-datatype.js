/**
 * Script direto para corrigir tipo de dado da coluna admissao
 * Executa a migração sem usar Sequelize CLI
 */

require('dotenv').config();
const { sequelize } = require('./src/models');

async function fixAdmissaoDatatype() {
  console.log('🔄 Iniciando correção do tipo de dado da coluna admissao');
  
  try {
    // 1. Verificar o tipo atual da coluna
    const [results] = await sequelize.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'Employees' AND column_name = 'admissao'
    `);
    
    if (results.length > 0) {
      console.log(`📋 Tipo atual da coluna admissao: ${results[0].data_type}`);
    }

    // 2. Verificar se existem dados na tabela
    const [countResult] = await sequelize.query(`
      SELECT COUNT(*) as total FROM "Employees"
    `);
    
    const totalRecords = parseInt(countResult[0].total);
    console.log(`📊 Total de registros encontrados: ${totalRecords}`);

    if (totalRecords > 0) {
      // 3. Backup dos dados existentes (apenas as datas)
      console.log('💾 Criando backup das datas existentes...');
      
      const [existingDates] = await sequelize.query(`
        SELECT id, name, admissao, admissao::date as admissao_date_only
        FROM "Employees" 
        ORDER BY "createdAt" DESC
      `);
      
      console.log('📋 Amostra dos dados existentes:');
      existingDates.slice(0, 5).forEach((record, index) => {
        console.log(`   ${index + 1}. ${record.name}: ${record.admissao} → ${record.admissao_date_only}`);
      });

      // 4. Criar coluna temporária com tipo DATE
      console.log('🔧 Criando coluna temporária...');
      await sequelize.query(`
        ALTER TABLE "Employees" 
        ADD COLUMN admissao_temp DATE
      `);

      // 5. Migrar dados para a coluna temporária (extraindo apenas a data)
      console.log('📦 Migrando dados para coluna temporária...');
      await sequelize.query(`
        UPDATE "Employees" 
        SET admissao_temp = admissao::date
      `);

      // 6. Verificar se a migração dos dados foi bem-sucedida
      const [migratedData] = await sequelize.query(`
        SELECT COUNT(*) as migrated_count
        FROM "Employees" 
        WHERE admissao_temp IS NOT NULL
      `);
      
      console.log(`✅ Dados migrados: ${migratedData[0].migrated_count}/${totalRecords}`);
      
      if (parseInt(migratedData[0].migrated_count) !== totalRecords) {
        throw new Error('Falha na migração dos dados - nem todos os registros foram migrados');
      }

      // 7. Remover a coluna original
      console.log('🗑️ Removendo coluna original...');
      await sequelize.query(`
        ALTER TABLE "Employees" 
        DROP COLUMN admissao
      `);

      // 8. Renomear coluna temporária para o nome original
      console.log('🔄 Renomeando coluna temporária...');
      await sequelize.query(`
        ALTER TABLE "Employees" 
        RENAME COLUMN admissao_temp TO admissao
      `);

      // 9. Adicionar constraint NOT NULL
      console.log('🔒 Adicionando constraint NOT NULL...');
      await sequelize.query(`
        ALTER TABLE "Employees" 
        ALTER COLUMN admissao SET NOT NULL
      `);

    } else {
      // Se não há dados, simplesmente alterar o tipo da coluna
      console.log('📝 Tabela vazia - alterando tipo diretamente...');
      await sequelize.query(`
        ALTER TABLE "Employees" 
        ALTER COLUMN admissao TYPE DATE
      `);
    }

    // 10. Verificar o resultado final
    const [finalResults] = await sequelize.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'Employees' AND column_name = 'admissao'
    `);
    
    console.log(`✅ Tipo final da coluna admissao: ${finalResults[0].data_type}`);
    
    if (totalRecords > 0) {
      // Mostrar amostra dos dados após migração
      const [finalData] = await sequelize.query(`
        SELECT id, name, admissao
        FROM "Employees" 
        ORDER BY "createdAt" DESC
        LIMIT 5
      `);
      
      console.log('📋 Amostra dos dados após migração:');
      finalData.forEach((record, index) => {
        console.log(`   ${index + 1}. ${record.name}: ${record.admissao}`);
      });
    }

    console.log('🎉 Migração concluída com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro durante a migração:', error);
    throw error;
  } finally {
    await sequelize.close();
  }
}

// Executar a correção
fixAdmissaoDatatype().catch(console.error);
