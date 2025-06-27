const axios = require('axios');
const { performance } = require('perf_hooks');

const BASE_URL = 'http://localhost:5002/api';
const TEST_USER = {
  email: 'behringer@example.com',
  password: '123456'
};

let authToken = '';

async function performanceTest() {
  console.log('🚀 INICIANDO TESTE DE PERFORMANCE E ESTABILIDADE\n');
  
  try {
    // Login
    console.log('🔐 Fazendo login...');
    const loginStart = performance.now();
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, TEST_USER);
    const loginEnd = performance.now();
    authToken = loginResponse.data.accessToken;
    console.log(`✅ Login: ${(loginEnd - loginStart).toFixed(2)}ms`);
    
    // Teste de múltiplas requisições simultâneas
    console.log('\n📊 Testando múltiplas requisições simultâneas...');
    const concurrentRequests = [];
    const requestCount = 10;
    
    for (let i = 0; i < requestCount; i++) {
      concurrentRequests.push(
        axios.get(`${BASE_URL}/employees`, {
          headers: { Authorization: `Bearer ${authToken}` }
        })
      );
    }
    
    const concurrentStart = performance.now();
    const results = await Promise.all(concurrentRequests);
    const concurrentEnd = performance.now();
    
    console.log(`✅ ${requestCount} requisições simultâneas: ${(concurrentEnd - concurrentStart).toFixed(2)}ms`);
    console.log(`📈 Média por requisição: ${((concurrentEnd - concurrentStart) / requestCount).toFixed(2)}ms`);
    
    // Teste de endpoints críticos com medição de tempo
    const endpoints = [
      { name: 'Colaboradores', url: '/employees' },
      { name: 'EPIs', url: '/equipment' },
      { name: 'Unidades', url: '/units' },
      { name: 'Empresas', url: '/companies' },
      { name: 'Analytics', url: '/analytics/dashboard' },
      { name: 'Confirmações', url: '/confirmations' }
    ];
    
    console.log('\n⏱️ Testando tempo de resposta dos endpoints:');
    for (const endpoint of endpoints) {
      const start = performance.now();
      try {
        await axios.get(`${BASE_URL}${endpoint.url}`, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        const end = performance.now();
        const responseTime = (end - start).toFixed(2);
        const status = responseTime < 1000 ? '✅' : responseTime < 3000 ? '⚠️' : '❌';
        console.log(`${status} ${endpoint.name}: ${responseTime}ms`);
      } catch (error) {
        console.log(`❌ ${endpoint.name}: ERRO - ${error.response?.status || error.message}`);
      }
    }
    
    // Teste de stress com requisições sequenciais
    console.log('\n🔄 Teste de stress (50 requisições sequenciais)...');
    const stressStart = performance.now();
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < 50; i++) {
      try {
        await axios.get(`${BASE_URL}/employees`, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        successCount++;
      } catch (error) {
        errorCount++;
      }
    }
    
    const stressEnd = performance.now();
    console.log(`✅ Teste de stress concluído: ${(stressEnd - stressStart).toFixed(2)}ms`);
    console.log(`📊 Sucessos: ${successCount}, Erros: ${errorCount}`);
    console.log(`📈 Taxa de sucesso: ${((successCount / 50) * 100).toFixed(1)}%`);
    
    // Teste de memória (simulação de carga)
    console.log('\n🧠 Teste de uso de memória...');
    const memoryBefore = process.memoryUsage();
    
    // Criar múltiplas requisições para simular carga
    const heavyRequests = [];
    for (let i = 0; i < 20; i++) {
      heavyRequests.push(
        axios.get(`${BASE_URL}/analytics/dashboard`, {
          headers: { Authorization: `Bearer ${authToken}` }
        })
      );
    }
    
    await Promise.all(heavyRequests);
    
    const memoryAfter = process.memoryUsage();
    console.log(`📊 Memória antes: ${(memoryBefore.heapUsed / 1024 / 1024).toFixed(2)} MB`);
    console.log(`📊 Memória depois: ${(memoryAfter.heapUsed / 1024 / 1024).toFixed(2)} MB`);
    console.log(`📈 Diferença: ${((memoryAfter.heapUsed - memoryBefore.heapUsed) / 1024 / 1024).toFixed(2)} MB`);
    
    console.log('\n🎉 TESTE DE PERFORMANCE CONCLUÍDO COM SUCESSO!');
    
  } catch (error) {
    console.error('\n❌ ERRO NO TESTE DE PERFORMANCE:', error.response?.data || error.message);
    process.exit(1);
  }
}

// Teste de conectividade de rede
async function networkConnectivityTest() {
  console.log('\n🌐 TESTANDO CONECTIVIDADE DE REDE...');
  
  const testUrls = [
    'http://localhost:5002/api/auth/login',
    'http://localhost:5173',
    'https://www.google.com',
    'https://nominatim.openstreetmap.org'
  ];
  
  for (const url of testUrls) {
    try {
      const start = performance.now();
      await axios.get(url, { timeout: 5000 });
      const end = performance.now();
      console.log(`✅ ${url}: ${(end - start).toFixed(2)}ms`);
    } catch (error) {
      console.log(`❌ ${url}: ${error.code || error.message}`);
    }
  }
}

async function runPerformanceTests() {
  await performanceTest();
  await networkConnectivityTest();
}

runPerformanceTests().catch(console.error);
