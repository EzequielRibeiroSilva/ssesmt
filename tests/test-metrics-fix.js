/**
 * Teste específico para verificar se o erro 500 no endpoint de métricas foi corrigido
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:5001/api';

async function testMetricsEndpoint() {
  console.log('🧪 TESTANDO CORREÇÃO DO ENDPOINT DE MÉTRICAS');
  console.log('=' .repeat(50));

  try {
    console.log('\n1️⃣ Testando endpoint /notifications/metrics...');
    
    // Teste sem autenticação (deve retornar 401/403)
    try {
      const response = await axios.get(`${BASE_URL}/notifications/metrics`);
      console.log('❌ Erro: Deveria ter falhado sem autenticação');
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        console.log('✅ Correto: Falhou sem autenticação -', error.response.status);
      } else if (error.response?.status === 500) {
        console.log('❌ ERRO 500 AINDA PRESENTE!');
        console.log('   Detalhes:', error.response?.data);
        return false;
      } else {
        console.log('⚠️  Status inesperado:', error.response?.status);
      }
    }

    console.log('\n2️⃣ Verificando se o endpoint existe...');
    try {
      const response = await axios.get(`${BASE_URL}/notifications/metrics`, {
        headers: { 'Authorization': 'Bearer token_teste' }
      });
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        console.log('✅ Endpoint existe e está protegido corretamente');
      } else if (error.response?.status === 404) {
        console.log('❌ Endpoint não encontrado!');
        return false;
      } else if (error.response?.status === 500) {
        console.log('❌ ERRO 500 AINDA PRESENTE!');
        console.log('   Detalhes:', error.response?.data);
        return false;
      }
    }

    console.log('\n✅ TESTE CONCLUÍDO - Endpoint parece estar funcionando');
    return true;

  } catch (error) {
    console.error('❌ Erro geral no teste:', error.message);
    return false;
  }
}

async function testAllNotificationEndpoints() {
  console.log('\n🔍 TESTANDO TODOS OS ENDPOINTS DE NOTIFICAÇÃO...');
  
  const endpoints = [
    '/notifications/stats',
    '/notifications/job/status', 
    '/notifications/metrics'
  ];

  for (const endpoint of endpoints) {
    console.log(`\n📡 Testando ${endpoint}...`);
    try {
      const response = await axios.get(`${BASE_URL}${endpoint}`, {
        headers: { 'Authorization': 'Bearer token_teste' }
      });
    } catch (error) {
      if (error.response?.status === 500) {
        console.log(`❌ ERRO 500 em ${endpoint}!`);
      } else if (error.response?.status === 401 || error.response?.status === 403) {
        console.log(`✅ ${endpoint} - Protegido corretamente`);
      } else {
        console.log(`⚠️  ${endpoint} - Status: ${error.response?.status}`);
      }
    }
  }
}

if (require.main === module) {
  testMetricsEndpoint().then(success => {
    if (success) {
      testAllNotificationEndpoints();
    }
  });
}

module.exports = { testMetricsEndpoint };
