const path = require('path');
const { Sequelize } = require('./backend/node_modules/sequelize');

// Configuração do banco
const sequelize = new Sequelize('ssesmt_dev', 'postgres', 'postgres', {
  host: 'localhost',
  port: 5432,
  dialect: 'postgresql',
  logging: console.log
});

async function resetProgramasSST() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conectado ao banco de dados');

    // 1. Descobrir chaves
    console.log('\n🔍 DESCOBRINDO CHAVES...');
    
    const [userResults] = await sequelize.query(`
      SELECT id AS user_id FROM "Users" WHERE email = 'apple@gmail.com'
    `);
    
    const [unitResults] = await sequelize.query(`
      SELECT id AS unit_id, "CompanyId" as company_id FROM "Units" WHERE name = 'Apple Norte'
    `);
    
    console.log('👤 Usuário:', userResults);
    console.log('🏢 Unidade:', unitResults);
    
    if (userResults.length === 0 || unitResults.length === 0) {
      console.log('❌ Usuário ou unidade não encontrados');
      return;
    }
    
    const userId = userResults[0].user_id;
    const unitId = unitResults[0].unit_id;
    const companyId = unitResults[0].company_id;
    
    // 2. Contar PGRs antes
    const [pgrsBefore] = await sequelize.query(`
      SELECT p.id AS pgr_id, p.identificador
      FROM "PGRs" p
      WHERE p."unitId" = '${unitId}' AND p."companyId" = '${companyId}'
    `);
    
    console.log(`\n📊 PGRs ANTES: ${pgrsBefore.length}`);
    pgrsBefore.forEach(pgr => console.log(`  - ${pgr.identificador} (ID: ${pgr.pgr_id})`));
    
    // 3. Contar PCMSOs antes
    const [pcmsosBefore] = await sequelize.query(`
      SELECT pc.id AS pcmso_id, pc.identificador
      FROM "PCMSOs" pc
      WHERE pc."pgrId" IN (
        SELECT p.id FROM "PGRs" p 
        WHERE p."unitId" = '${unitId}' AND p."companyId" = '${companyId}'
      )
    `);
    
    console.log(`\n📊 PCMSOs ANTES: ${pcmsosBefore.length}`);
    pcmsosBefore.forEach(pcmso => console.log(`  - ${pcmso.identificador} (ID: ${pcmso.pcmso_id})`));
    
    // 4. EXCLUSÃO TRANSACIONAL
    console.log('\n🗑️ INICIANDO EXCLUSÃO TRANSACIONAL...');
    
    const transaction = await sequelize.transaction();
    
    try {
      // Coletar IDs alvo
      const pgrIds = pgrsBefore.map(p => p.pgr_id);
      const pcmsoIds = pcmsosBefore.map(p => p.pcmso_id);
      
      if (pgrIds.length > 0) {
        // 1) Dependências de PCMSO
        if (pcmsoIds.length > 0) {
          await sequelize.query(`DELETE FROM "PCMSOSectorExams" WHERE "pcmsoId" IN (${pcmsoIds.join(',')})`, { transaction });
          await sequelize.query(`DELETE FROM "PCMSOFunctionExams" WHERE "pcmsoId" IN (${pcmsoIds.join(',')})`, { transaction });
          console.log('✅ Dependências de PCMSO removidas');
        }
        
        // 2) PCMSO
        if (pcmsoIds.length > 0) {
          await sequelize.query(`DELETE FROM "PCMSOs" WHERE id IN (${pcmsoIds.join(',')})`, { transaction });
          console.log('✅ PCMSOs removidos');
        }
        
        // 3) Dependências do PGR (se existirem)
        await sequelize.query(`DELETE FROM "PGRFunctions" WHERE "pgrId" IN (${pgrIds.join(',')})`, { transaction });
        console.log('✅ Dependências de PGR removidas');
        
        // 4) PGR
        await sequelize.query(`DELETE FROM "PGRs" WHERE id IN (${pgrIds.join(',')})`, { transaction });
        console.log('✅ PGRs removidos');
      }
      
      await transaction.commit();
      console.log('✅ TRANSAÇÃO COMMITADA COM SUCESSO');
      
    } catch (error) {
      await transaction.rollback();
      console.error('❌ ERRO NA TRANSAÇÃO - ROLLBACK:', error);
      throw error;
    }
    
    // 5. Confirmação pós-delete
    console.log('\n🔍 CONFIRMAÇÃO PÓS-DELETE...');
    
    const [pgrsAfter] = await sequelize.query(`
      SELECT p.id FROM "PGRs" p
      WHERE p."unitId" = '${unitId}' AND p."companyId" = '${companyId}'
    `);
    
    const [pcmsosAfter] = await sequelize.query(`
      SELECT pc.id FROM "PCMSOs" pc
      WHERE pc."pgrId" IN (
        SELECT p.id FROM "PGRs" p 
        WHERE p."unitId" = '${unitId}' AND p."companyId" = '${companyId}'
      )
    `);
    
    console.log(`\n📊 RESULTADO FINAL:`);
    console.log(`  PGRs ANTES: ${pgrsBefore.length} → DEPOIS: ${pgrsAfter.length}`);
    console.log(`  PCMSOs ANTES: ${pcmsosBefore.length} → DEPOIS: ${pcmsosAfter.length}`);
    
    if (pgrsAfter.length === 0 && pcmsosAfter.length === 0) {
      console.log('✅ RESET CONCLUÍDO COM SUCESSO!');
    } else {
      console.log('⚠️ AINDA EXISTEM REGISTROS REMANESCENTES');
    }
    
  } catch (error) {
    console.error('❌ ERRO:', error);
  } finally {
    await sequelize.close();
  }
}

resetProgramasSST();
