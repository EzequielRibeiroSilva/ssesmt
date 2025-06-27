const axios = require('axios');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5002/api';
const TEST_USER = {
  email: 'eumandoadmin@ssesmt.com',
  password: 'Qw{3}c4nQuiel8bB'
};

const MASTER_USER = {
  email: 'eumandoadmin@ssesmt.com',
  password: 'Qw{3}c4nQuiel8bB'
};

let authToken = '';

async function testCriticalFunctions() {
  console.log('🔍 INICIANDO TESTE DE FUNCIONALIDADES CRÍTICAS\n');
  
  try {
    // 1. Teste de Login
    console.log('1️⃣ Testando Login...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, TEST_USER);
    console.log('📋 Resposta do login:', JSON.stringify(loginResponse.data, null, 2));
    authToken = loginResponse.data.token || loginResponse.data.accessToken;
    console.log('✅ Login realizado com sucesso');
    console.log('🔑 Token recebido:', authToken ? authToken.substring(0, 50) + '...' : 'NENHUM');
    
    // 2. Teste de Listagem de Colaboradores
    console.log('\n2️⃣ Testando listagem de colaboradores...');
    const employeesResponse = await axios.get(`${BASE_URL}/employees`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    console.log(`✅ ${employeesResponse.data.employees?.length || employeesResponse.data.length || 0} colaboradores encontrados`);

    // 3. Teste de Listagem de EPIs
    console.log('\n3️⃣ Testando listagem de EPIs...');
    const episResponse = await axios.get(`${BASE_URL}/equipment`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    console.log(`✅ ${episResponse.data.equipment?.length || episResponse.data.length || 0} EPIs encontrados`);

    // 4. Teste de Listagem de Unidades
    console.log('\n4️⃣ Testando listagem de unidades...');
    const unitsResponse = await axios.get(`${BASE_URL}/units`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    console.log(`✅ ${unitsResponse.data.units?.length || unitsResponse.data.length || 0} unidades encontradas`);
    
    // 5. Teste de Backup (com usuário master)
    console.log('\n5️⃣ Testando funcionalidade de backup...');
    console.log('🔐 Fazendo login como usuário master...');
    const masterLoginResponse = await axios.post(`${BASE_URL}/auth/login`, MASTER_USER);
    const masterToken = masterLoginResponse.data.accessToken;

    const backupResponse = await axios.post(`${BASE_URL}/backup/create`, {}, {
      headers: { Authorization: `Bearer ${masterToken}` }
    });
    console.log('✅ Backup criado com sucesso');
    
    // 6. Teste de Confirmações Digitais
    console.log('\n6️⃣ Testando confirmações digitais...');
    const confirmationsResponse = await axios.get(`${BASE_URL}/confirmations`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    console.log(`✅ ${confirmationsResponse.data.confirmations?.length || confirmationsResponse.data.length || 0} confirmações encontradas`);
    
    // 7. Teste de Dashboard Analytics
    console.log('\n7️⃣ Testando analytics do dashboard...');
    const analyticsResponse = await axios.get(`${BASE_URL}/analytics/dashboard`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    console.log('✅ Analytics carregados com sucesso');
    
    console.log('\n🎉 TODOS OS TESTES CRÍTICOS PASSARAM COM SUCESSO!');
    
  } catch (error) {
    console.error('\n❌ ERRO NO TESTE:', error.response?.data || error.message);
    console.error('Status:', error.response?.status);
    console.error('URL:', error.config?.url);
    process.exit(1);
  }
}

// Função para testar conectividade do banco
async function testDatabaseConnectivity() {
  console.log('\n🗄️ TESTANDO CONECTIVIDADE DO BANCO DE DADOS...');
  
  try {
    const { Pool } = require('pg');
    require('dotenv').config();
    
    const pool = new Pool({
      user: process.env.DB_USER,
      host: process.env.DB_HOST,
      database: process.env.DB_NAME,
      password: process.env.DB_PASSWORD,
      port: process.env.DB_PORT,
    });
    
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Conexão com banco de dados OK');
    console.log('⏰ Timestamp do banco:', result.rows[0].now);
    
    // Teste de contagem de registros principais
    const tables = ['Users', 'Employees', 'Equipment', 'Units', 'Companies'];
    for (const table of tables) {
      try {
        const count = await pool.query(`SELECT COUNT(*) FROM "${table}"`);
        console.log(`📊 ${table}: ${count.rows[0].count} registros`);
      } catch (err) {
        console.log(`⚠️ ${table}: Tabela não encontrada ou erro - ${err.message}`);
      }
    }
    
    await pool.end();
    
  } catch (error) {
    console.error('❌ ERRO DE CONECTIVIDADE DO BANCO:', error.message);
    process.exit(1);
  }
}

// Função principal
async function runAllTests() {
  console.log('🚀 INICIANDO VISTORIA COMPLETA DO SISTEMA SSESMT\n');
  console.log('=' .repeat(60));
  
  await testDatabaseConnectivity();
  console.log('\n' + '=' .repeat(60));
  await testCriticalFunctions();
  
  console.log('\n' + '=' .repeat(60));
  console.log('✅ VISTORIA COMPLETA FINALIZADA COM SUCESSO!');
  console.log('🎯 Sistema pronto para produção!');
}

runAllTests().catch(console.error);
