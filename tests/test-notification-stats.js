/**
 * Teste específico para verificar se as estatísticas de notificação estão funcionando
 */

const axios = require('axios');

// Configuração
const BASE_URL = 'http://localhost:5001/api';

async function testNotificationStats() {
  console.log('🧪 TESTANDO ESTATÍSTICAS DE NOTIFICAÇÃO');
  console.log('=' .repeat(50));

  try {
    // Primeiro, vamos testar sem autenticação para ver o erro
    console.log('\n1️⃣ Testando sem autenticação...');
    try {
      const response = await axios.get(`${BASE_URL}/notifications/stats`);
      console.log('❌ Erro: Deveria ter falhado sem autenticação');
    } catch (error) {
      console.log('✅ Correto: Falhou sem autenticação -', error.response?.status, error.response?.data?.message);
    }

    // Agora vamos testar com um token inválido
    console.log('\n2️⃣ Testando com token inválido...');
    try {
      const response = await axios.get(`${BASE_URL}/notifications/stats`, {
        headers: { 'Authorization': 'Bearer token_invalido' }
      });
      console.log('❌ Erro: Deveria ter falhado com token inválido');
    } catch (error) {
      console.log('✅ Correto: Falhou com token inválido -', error.response?.status, error.response?.data?.message);
    }

    // Teste com usuário comum (se você tiver um token)
    console.log('\n3️⃣ Testando estrutura da resposta esperada...');
    console.log('📋 A API deveria retornar:');
    console.log(`{
  "success": true,
  "data": {
    "total": 123,
    "pending": 45,
    "confirmed": 67,
    "expired": 11,
    "last30Days": 89
  }
}`);

    // Verificar se o endpoint existe
    console.log('\n4️⃣ Verificando se o endpoint existe...');
    try {
      const response = await axios.get(`${BASE_URL}/notifications/stats`, {
        headers: { 'Authorization': 'Bearer token_qualquer' }
      });
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        console.log('✅ Endpoint existe (erro de autenticação/autorização)');
      } else if (error.response?.status === 404) {
        console.log('❌ Endpoint não encontrado!');
      } else {
        console.log('⚠️  Erro inesperado:', error.response?.status, error.response?.data);
      }
    }

    console.log('\n5️⃣ Verificando tabela DigitalConfirmations...');
    console.log('💡 Para verificar se há dados na tabela, execute no banco:');
    console.log('   SELECT status, COUNT(*) FROM "DigitalConfirmations" GROUP BY status;');

  } catch (error) {
    console.error('❌ Erro geral:', error.message);
  }

  console.log('\n' + '=' .repeat(50));
  console.log('📋 PRÓXIMOS PASSOS PARA DIAGNÓSTICO:');
  console.log('1. Verificar se você está logado como admin/master');
  console.log('2. Verificar se há dados na tabela DigitalConfirmations');
  console.log('3. Verificar logs do backend para erros');
  console.log('4. Verificar se o token JWT está válido');
  console.log('5. Verificar se a empresa tem confirmações digitais');
}

// Função para testar com dados mockados
function testFrontendWithMockData() {
  console.log('\n🎭 TESTE COM DADOS MOCKADOS PARA O FRONTEND:');
  console.log('Para testar o frontend, adicione temporariamente no NotificationDashboard.jsx:');
  console.log(`
// Adicionar após a linha 'const { user } = useAuth();'
useEffect(() => {
  // Dados mockados para teste
  setStats({
    total: 150,
    pending: 45,
    confirmed: 89,
    expired: 16,
    last30Days: 120
  });
  setLoading(false);
}, []);
`);
}

if (require.main === module) {
  testNotificationStats();
  testFrontendWithMockData();
}

module.exports = { testNotificationStats };
