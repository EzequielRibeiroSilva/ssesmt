// Teste específico para formatação de CNPJ no PDF
const { Pool } = require('pg');

const pool = new Pool({
  user: 'ezequielribeiro',
  host: 'localhost',
  database: 'ssesmt',
  password: '',
  port: 5432,
});

// Função para formatar CNPJ (mesma do epiPdfService.js)
const formatCNPJ = (cnpj) => {
  if (!cnpj) return '';

  // Remove todos os caracteres não numéricos
  const cleanCNPJ = cnpj.toString().replace(/\D/g, '');

  // Se tem exatamente 14 dígitos, formatar normalmente
  if (cleanCNPJ.length === 14) {
    return cleanCNPJ.replace(
      /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
      '$1.$2.$3/$4-$5'
    );
  }
  
  // Se tem mais de 14 dígitos, pegar os últimos 14 dígitos
  if (cleanCNPJ.length > 14) {
    const last14Digits = cleanCNPJ.slice(-14);
    return last14Digits.replace(
      /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
      '$1.$2.$3/$4-$5'
    );
  }
  
  // Se tem menos de 14 dígitos, retornar sem formatação
  return cnpj;
};

async function testPdfCNPJ() {
  try {
    console.log('🔍 Testando formatação de CNPJ para PDF...');
    
    // Buscar dados reais que seriam usados no PDF
    const query = `
      SELECT
        c.name as company_name,
        c.cnpj as company_cnpj,
        u.name as unit_name,
        u.cnpj as unit_cnpj
      FROM "Companies" c
      LEFT JOIN "Units" u ON u."CompanyId" = c.id
      WHERE c.cnpj IS NOT NULL
      LIMIT 1
    `;
    
    const result = await pool.query(query);
    
    if (result.rows.length > 0) {
      const data = result.rows[0];
      console.log('\n📊 DADOS ENCONTRADOS:');
      console.log(`Empresa: ${data.company_name}`);
      console.log(`CNPJ Empresa: '${data.company_cnpj}' (length: ${data.company_cnpj?.length})`);
      console.log(`Unidade: ${data.unit_name}`);
      console.log(`CNPJ Unidade: '${data.unit_cnpj}' (length: ${data.unit_cnpj?.length})`);
      
      console.log('\n🔧 TESTE DE FORMATAÇÃO:');
      const cnpjToUse = data.unit_cnpj || data.company_cnpj;
      console.log(`CNPJ original: '${cnpjToUse}'`);
      console.log(`CNPJ formatado: '${formatCNPJ(cnpjToUse)}'`);
      
      // Simular o que acontece no template
      const templateResult = `\${formatCNPJ(unit.cnpj || company.cnpj) || 'Não informado'}`;
      console.log(`Template: ${templateResult}`);
      console.log(`Resultado real: '${formatCNPJ(data.unit_cnpj || data.company_cnpj) || 'Não informado'}'`);
    } else {
      console.log('❌ Nenhum dado encontrado para empresa "testando"');
    }
    
    await pool.end();
    
  } catch (error) {
    console.error('❌ Erro:', error);
    process.exit(1);
  }
}

testPdfCNPJ();
