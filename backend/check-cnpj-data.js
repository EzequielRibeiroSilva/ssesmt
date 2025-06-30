const { Pool } = require('pg');

const pool = new Pool({
  user: 'ezequielribeiro',
  host: 'localhost',
  database: 'ssesmt',
  password: '',
  port: 5432,
});

async function checkCNPJData() {
  try {
    console.log('🔍 Verificando dados de CNPJ no banco...');
    
    // Verificar empresas
    const companiesResult = await pool.query('SELECT id, name, cnpj FROM "Companies" LIMIT 5');
    console.log('\n📊 EMPRESAS:');
    companiesResult.rows.forEach(company => {
      console.log(`  ${company.name}: '${company.cnpj}' (length: ${company.cnpj?.length})`);
    });
    
    // Verificar unidades
    const unitsResult = await pool.query('SELECT id, name, cnpj FROM "Units" LIMIT 5');
    console.log('\n📍 UNIDADES:');
    unitsResult.rows.forEach(unit => {
      console.log(`  ${unit.name}: '${unit.cnpj}' (length: ${unit.cnpj?.length})`);
    });
    
    await pool.end();
    console.log('\n✅ Verificação concluída');
    
  } catch (error) {
    console.error('❌ Erro:', error);
    process.exit(1);
  }
}

checkCNPJData();
