/**
 * Teste dos Endpoints de Notificação
 * Verifica se todos os botões do Dashboard de Notificações estão funcionando
 */

const axios = require('axios');

// Configuração base
const BASE_URL = 'http://localhost:5001/api';
const ADMIN_TOKEN = 'seu_token_admin_aqui'; // Substitua pelo token real

// Headers com autenticação
const headers = {
  'Authorization': `Bearer ${ADMIN_TOKEN}`,
  'Content-Type': 'application/json'
};

/**
 * Teste do botão "Atualizar" - GET /notifications/stats
 */
async function testGetStats() {
  console.log('\n🔄 Testando: Botão "Atualizar" - GET /notifications/stats');
  try {
    const response = await axios.get(`${BASE_URL}/notifications/stats`, { headers });
    console.log('✅ Status:', response.status);
    console.log('📊 Dados:', response.data.data);
    return true;
  } catch (error) {
    console.log('❌ Erro:', error.response?.status, error.response?.data?.message);
    return false;
  }
}

/**
 * Teste do botão "Executar Job" - POST /notifications/job/run
 */
async function testRunJob() {
  console.log('\n⚡ Testando: Botão "Executar Job" - POST /notifications/job/run');
  try {
    const response = await axios.post(`${BASE_URL}/notifications/job/run`, {}, { headers });
    console.log('✅ Status:', response.status);
    console.log('📝 Mensagem:', response.data.message);
    return true;
  } catch (error) {
    console.log('❌ Erro:', error.response?.status, error.response?.data?.message);
    return false;
  }
}

/**
 * Teste do botão "Processar Lembretes" - POST /notifications/process
 */
async function testProcessReminders() {
  console.log('\n📧 Testando: Botão "Processar Lembretes" - POST /notifications/process');
  try {
    const response = await axios.post(`${BASE_URL}/notifications/process`, 
      { type: 'reminders' }, 
      { headers }
    );
    console.log('✅ Status:', response.status);
    console.log('📝 Mensagem:', response.data.message);
    return true;
  } catch (error) {
    console.log('❌ Erro:', error.response?.status, error.response?.data?.message);
    return false;
  }
}

/**
 * Teste do botão "Processar Expiradas" - POST /notifications/process
 */
async function testProcessExpired() {
  console.log('\n⏰ Testando: Botão "Processar Expiradas" - POST /notifications/process');
  try {
    const response = await axios.post(`${BASE_URL}/notifications/process`, 
      { type: 'expired' }, 
      { headers }
    );
    console.log('✅ Status:', response.status);
    console.log('📝 Mensagem:', response.data.message);
    return true;
  } catch (error) {
    console.log('❌ Erro:', error.response?.status, error.response?.data?.message);
    return false;
  }
}

/**
 * Teste do botão "Processar Alertas do Sistema" - POST /notifications/process
 */
async function testProcessSystemAlerts() {
  console.log('\n🚨 Testando: Botão "Processar Alertas do Sistema" - POST /notifications/process');
  try {
    const response = await axios.post(`${BASE_URL}/notifications/process`, 
      { type: 'system_alerts' }, 
      { headers }
    );
    console.log('✅ Status:', response.status);
    console.log('📝 Mensagem:', response.data.message);
    return true;
  } catch (error) {
    console.log('❌ Erro:', error.response?.status, error.response?.data?.message);
    return false;
  }
}

/**
 * Teste do botão "Processar Todas" - POST /notifications/process
 */
async function testProcessAll() {
  console.log('\n⚡ Testando: Botão "Processar Todas" - POST /notifications/process');
  try {
    const response = await axios.post(`${BASE_URL}/notifications/process`, 
      { type: 'all' }, 
      { headers }
    );
    console.log('✅ Status:', response.status);
    console.log('📝 Mensagem:', response.data.message);
    return true;
  } catch (error) {
    console.log('❌ Erro:', error.response?.status, error.response?.data?.message);
    return false;
  }
}

/**
 * Teste do status do job - GET /notifications/job/status
 */
async function testJobStatus() {
  console.log('\n📊 Testando: Status do Job - GET /notifications/job/status');
  try {
    const response = await axios.get(`${BASE_URL}/notifications/job/status`, { headers });
    console.log('✅ Status:', response.status);
    console.log('📊 Status do Job:', response.data.data);
    return true;
  } catch (error) {
    console.log('❌ Erro:', error.response?.status, error.response?.data?.message);
    return false;
  }
}

/**
 * Teste das métricas - GET /notifications/metrics
 */
async function testMetrics() {
  console.log('\n📈 Testando: Métricas - GET /notifications/metrics');
  try {
    const response = await axios.get(`${BASE_URL}/notifications/metrics`, { headers });
    console.log('✅ Status:', response.status);
    console.log('📊 Métricas:', response.data.data);
    return true;
  } catch (error) {
    console.log('❌ Erro:', error.response?.status, error.response?.data?.message);
    return false;
  }
}

/**
 * Executar todos os testes
 */
async function runAllTests() {
  console.log('🧪 INICIANDO TESTES DOS ENDPOINTS DE NOTIFICAÇÃO');
  console.log('=' .repeat(60));

  const tests = [
    { name: 'Estatísticas (Atualizar)', fn: testGetStats },
    { name: 'Status do Job', fn: testJobStatus },
    { name: 'Métricas', fn: testMetrics },
    { name: 'Executar Job', fn: testRunJob },
    { name: 'Processar Lembretes', fn: testProcessReminders },
    { name: 'Processar Expiradas', fn: testProcessExpired },
    { name: 'Processar Alertas do Sistema', fn: testProcessSystemAlerts },
    { name: 'Processar Todas', fn: testProcessAll }
  ];

  let passed = 0;
  let failed = 0;

  for (const test of tests) {
    const result = await test.fn();
    if (result) {
      passed++;
    } else {
      failed++;
    }
    
    // Aguardar 1 segundo entre testes
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('\n' + '=' .repeat(60));
  console.log('📊 RESULTADO DOS TESTES:');
  console.log(`✅ Passou: ${passed}`);
  console.log(`❌ Falhou: ${failed}`);
  console.log(`📈 Taxa de sucesso: ${((passed / tests.length) * 100).toFixed(1)}%`);

  if (failed === 0) {
    console.log('\n🎉 TODOS OS ENDPOINTS ESTÃO FUNCIONANDO CORRETAMENTE!');
  } else {
    console.log('\n⚠️  ALGUNS ENDPOINTS APRESENTARAM PROBLEMAS');
    console.log('💡 Verifique se:');
    console.log('   - O backend está rodando na porta 5001');
    console.log('   - Você está logado como admin/master');
    console.log('   - O token de autenticação está correto');
  }
}

// Executar testes se chamado diretamente
if (require.main === module) {
  runAllTests().catch(console.error);
}

module.exports = {
  testGetStats,
  testRunJob,
  testProcessReminders,
  testProcessExpired,
  testProcessSystemAlerts,
  testProcessAll,
  testJobStatus,
  testMetrics,
  runAllTests
};
