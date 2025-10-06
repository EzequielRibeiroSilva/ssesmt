/**
 * Script de Debug para Investigação de Timezone
 * Objetivo: Identificar a causa-raiz da discrepância de -1 dia na data de admissão
 */

require('dotenv').config();
const { Sequelize, DataTypes } = require('sequelize');

// Função parseDate atual (copiada do bulkImportService.js)
const parseDate = (dateStr) => {
  if (!dateStr) {
    return null;
  }

  // Formato ISO (YYYY-MM-DD) - retornar string para DATEONLY
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    // Validar se é uma data válida
    const [year, month, day] = dateStr.split('-').map(Number);
    const testDate = new Date(year, month - 1, day);

    if (testDate.getFullYear() === year &&
        testDate.getMonth() === month - 1 &&
        testDate.getDate() === day) {
      return dateStr; // Data válida, retornar string ISO
    }
    return null; // Data inválida
  }

  // Formato brasileiro (DD/MM/YYYY) - converter para ISO string
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [day, month, year] = dateStr.split('/').map(Number);

    // Validar se é uma data válida
    const testDate = new Date(year, month - 1, day);
    if (testDate.getFullYear() === year &&
        testDate.getMonth() === month - 1 &&
        testDate.getDate() === day) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    return null; // Data inválida
  }

  return null;
};

// Função parseDate antiga (da versão backup)
const parseDateOld = (dateStr) => {
  if (!dateStr) return null;

  // Formato ISO (YYYY-MM-DD)
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date(dateStr);
  }

  // Formato brasileiro (DD/MM/YYYY)
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [day, month, year] = dateStr.split('/');
    return new Date(year, month - 1, day);
  }

  return null;
};

async function debugTimezone() {
  console.log('🔍 INVESTIGAÇÃO TÉCNICA DE FUSO HORÁRIO');
  console.log('=====================================\n');

  // 1. Informações do Sistema
  console.log('1. CONFIGURAÇÃO DO AMBIENTE:');
  console.log(`   - Timezone do Sistema: ${Intl.DateTimeFormat().resolvedOptions().timeZone}`);
  console.log(`   - Offset UTC: ${new Date().getTimezoneOffset()} minutos`);
  console.log(`   - Data/Hora Local: ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`);
  console.log(`   - Data/Hora UTC: ${new Date().toISOString()}`);
  console.log(`   - NODE_ENV: ${process.env.NODE_ENV}`);
  console.log('');

  // 2. Configuração do Sequelize
  console.log('2. CONFIGURAÇÃO DO SEQUELIZE:');
  
  // Configuração atual (com timezone)
  const sequelizeWithTZ = new Sequelize(
    process.env.DB_NAME || 'ssesmt',
    process.env.DB_USER || 'ezequielribeiro',
    process.env.DB_PASSWORD || '',
    {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      dialect: 'postgres',
      timezone: '-03:00', // Timezone do Brasil (GMT-3)
      dialectOptions: {
        useUTC: false,
        dateStrings: true,
        typeCast: true
      },
      logging: false
    }
  );

  // Configuração sem timezone (para comparação)
  const sequelizeNoTZ = new Sequelize(
    process.env.DB_NAME || 'ssesmt',
    process.env.DB_USER || 'ezequielribeiro',
    process.env.DB_PASSWORD || '',
    {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      dialect: 'postgres',
      logging: false
    }
  );

  try {
    // Testar conexão
    await sequelizeWithTZ.authenticate();
    console.log('   ✅ Conexão com timezone configurado: OK');
    
    await sequelizeNoTZ.authenticate();
    console.log('   ✅ Conexão sem timezone: OK');
    console.log('');

    // 3. Teste de Parsing de Datas
    console.log('3. TESTE DE PARSING DE DATAS:');
    const testDates = [
      '2024-01-15',      // ISO format
      '15/01/2024',      // Brazilian format
      '2024-12-25',      // ISO format (Christmas)
      '25/12/2024'       // Brazilian format (Christmas)
    ];

    testDates.forEach(dateStr => {
      console.log(`   Entrada: "${dateStr}"`);
      
      const parsedNew = parseDate(dateStr);
      const parsedOld = parseDateOld(dateStr);
      
      console.log(`   - parseDate (atual): ${parsedNew} (tipo: ${typeof parsedNew})`);
      console.log(`   - parseDateOld: ${parsedOld} (tipo: ${typeof parsedOld})`);
      
      if (parsedOld instanceof Date) {
        console.log(`   - parseDateOld UTC: ${parsedOld.toISOString()}`);
        console.log(`   - parseDateOld Local: ${parsedOld.toLocaleString('pt-BR')}`);
      }
      console.log('');
    });

    // 4. Teste com Modelo DATEONLY
    console.log('4. TESTE COM MODELO DATEONLY:');
    
    // Definir modelo de teste
    const TestEmployee = sequelizeWithTZ.define('TestEmployee', {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      admissao: {
        type: DataTypes.DATEONLY,
        allowNull: false
      }
    }, {
      tableName: 'test_employees',
      timestamps: false
    });

    // Criar tabela temporária
    await TestEmployee.sync({ force: true });
    console.log('   ✅ Tabela de teste criada');

    // Testar inserção com diferentes formatos
    const testData = [
      { input: '2024-01-15', method: 'string ISO' },
      { input: parseDate('15/01/2024'), method: 'parseDate brasileiro' },
      { input: new Date('2024-01-15'), method: 'Date object' }
    ];

    for (const test of testData) {
      try {
        console.log(`   Testando: ${test.method} - Valor: ${test.input}`);
        
        const employee = await TestEmployee.create({
          admissao: test.input
        });

        const retrieved = await TestEmployee.findByPk(employee.id);
        
        console.log(`   - Salvo no banco: ${retrieved.admissao}`);
        console.log(`   - Tipo retornado: ${typeof retrieved.admissao}`);
        console.log('   ✅ Sucesso\n');
        
      } catch (error) {
        console.log(`   ❌ Erro: ${error.message}\n`);
      }
    }

    // 5. Consulta direta no banco
    console.log('5. CONSULTA DIRETA NO BANCO:');
    const [results] = await sequelizeWithTZ.query(
      "SELECT admissao, admissao::text as admissao_text FROM test_employees LIMIT 3"
    );
    
    results.forEach((row, index) => {
      console.log(`   Registro ${index + 1}:`);
      console.log(`   - admissao: ${row.admissao} (tipo: ${typeof row.admissao})`);
      console.log(`   - admissao_text: ${row.admissao_text}`);
      console.log('');
    });

    // Limpar tabela de teste
    await TestEmployee.drop();
    console.log('   🧹 Tabela de teste removida');

  } catch (error) {
    console.error('❌ Erro durante o teste:', error);
  } finally {
    await sequelizeWithTZ.close();
    await sequelizeNoTZ.close();
  }

  console.log('\n🎯 CONCLUSÕES:');
  console.log('- Verifique se há diferença entre os valores salvos e recuperados');
  console.log('- Compare o comportamento entre parseDate atual vs antiga');
  console.log('- Observe se o timezone está afetando campos DATEONLY');
  console.log('- Analise se a configuração do Sequelize está causando conversões indesejadas');
}

// Executar debug
debugTimezone().catch(console.error);
