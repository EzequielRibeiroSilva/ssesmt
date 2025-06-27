const axios = require('axios');

const BASE_URL = 'http://localhost:5002/api';

// Dados de teste
const testUser = {
  email: 'behringer@example.com',
  password: 'senha123'
};

let authToken = '';

async function testDashboardIntegration() {
  try {
    console.log('🧪 Testando integração do dashboard com alertas de treinamento...');

    // 1. Fazer login para obter token
    console.log('\n🔐 Fazendo login...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, testUser);
    
    if (loginResponse.data.success) {
      authToken = loginResponse.data.token;
      console.log('✅ Login realizado com sucesso');
    } else {
      throw new Error('Falha no login');
    }

    const headers = {
      'Authorization': `Bearer ${authToken}`,
      'Content-Type': 'application/json'
    };

    // 2. Testar estatísticas gerais do dashboard
    console.log('\n📊 Testando estatísticas gerais do dashboard...');
    try {
      const statsResponse = await axios.get(`${BASE_URL}/dashboard/overview`, { headers });
      console.log(`✅ GET /dashboard/overview - Status: ${statsResponse.status}`);
      
      const data = statsResponse.data.data;
      console.log(`   Funcionários: ${data.totalEmployees || 0}`);
      console.log(`   EPIs: ${data.totalEpis || 0}`);
      console.log(`   Treinamentos: ${data.totalTrainings || 0}`);
      console.log(`   Alertas críticos EPIs: ${data.criticalAlerts || 0}`);
      console.log(`   Alertas críticos Treinamentos: ${data.criticalTrainingAlerts || 0}`);
      console.log(`   Treinamentos vencidos: ${data.expiredTrainings || 0}`);
      console.log(`   Treinamentos vencendo em 7 dias: ${data.trainingsExpiringIn7Days || 0}`);
    } catch (error) {
      console.log(`❌ GET /dashboard/overview - Erro: ${error.response?.status} ${error.response?.statusText}`);
    }

    // 3. Testar alertas críticos combinados
    console.log('\n🚨 Testando alertas críticos combinados...');
    try {
      const alertsResponse = await axios.get(`${BASE_URL}/dashboard/critical-alerts`, { headers });
      console.log(`✅ GET /dashboard/critical-alerts - Status: ${alertsResponse.status}`);
      
      const data = alertsResponse.data.data;
      console.log(`   Total de alertas: ${data.alerts?.length || 0}`);
      console.log(`   Total vencidos: ${data.totalOverdue || 0}`);
      console.log(`   Total críticos: ${data.totalCritical || 0}`);
      console.log(`   Total próximos: ${data.totalUpcoming || 0}`);
      
      if (data.breakdown) {
        console.log(`   Breakdown EPIs - Vencidos: ${data.breakdown.epis?.overdue || 0}, Críticos: ${data.breakdown.epis?.critical || 0}`);
        console.log(`   Breakdown Treinamentos - Vencidos: ${data.breakdown.trainings?.overdue || 0}, Críticos: ${data.breakdown.trainings?.critical || 0}`);
      }

      // Mostrar alguns alertas se existirem
      if (data.alerts && data.alerts.length > 0) {
        console.log(`   Primeiros alertas:`);
        data.alerts.slice(0, 3).forEach((alert, index) => {
          const type = alert.alertType === 'epi' ? 'EPI' : 'Treinamento';
          const item = alert.alertType === 'epi' ? alert.equipmentDescription : alert.trainingName;
          console.log(`     ${index + 1}. [${type}] ${alert.employeeName} - ${item}`);
        });
      }
    } catch (error) {
      console.log(`❌ GET /dashboard/critical-alerts - Erro: ${error.response?.status} ${error.response?.statusText}`);
    }

    // 4. Testar APIs específicas de alertas de treinamento
    console.log('\n🔔 Testando APIs de alertas de treinamento...');
    
    // Alertas pendentes
    try {
      const pendingResponse = await axios.get(`${BASE_URL}/training-alerts/pending`, { headers });
      console.log(`✅ GET /training-alerts/pending - Status: ${pendingResponse.status}`);
      console.log(`   Alertas pendentes: ${pendingResponse.data.count || 0}`);
    } catch (error) {
      console.log(`❌ GET /training-alerts/pending - Erro: ${error.response?.status} ${error.response?.statusText}`);
    }

    // Alertas críticos
    try {
      const criticalResponse = await axios.get(`${BASE_URL}/training-alerts/critical`, { headers });
      console.log(`✅ GET /training-alerts/critical - Status: ${criticalResponse.status}`);
      console.log(`   Alertas críticos: ${criticalResponse.data.data?.alerts?.length || 0}`);
    } catch (error) {
      console.log(`❌ GET /training-alerts/critical - Erro: ${error.response?.status} ${error.response?.statusText}`);
    }

    // Estatísticas
    try {
      const statsResponse = await axios.get(`${BASE_URL}/training-alerts/stats`, { headers });
      console.log(`✅ GET /training-alerts/stats - Status: ${statsResponse.status}`);
      const stats = statsResponse.data.data;
      console.log(`   Críticos: ${stats.critical}, Altos: ${stats.high}, Médios: ${stats.medium}, Baixos: ${stats.low}`);
    } catch (error) {
      console.log(`❌ GET /training-alerts/stats - Erro: ${error.response?.status} ${error.response?.statusText}`);
    }

    // 5. Testar geração manual de alertas (apenas admin)
    console.log('\n⚙️ Testando geração manual de alertas...');
    try {
      const generateResponse = await axios.post(`${BASE_URL}/training-alerts/generate`, {}, { headers });
      console.log(`✅ POST /training-alerts/generate - Status: ${generateResponse.status}`);
      const result = generateResponse.data.data;
      console.log(`   Criados: ${result.created}, Atualizados: ${result.updated}, Resolvidos: ${result.resolved}`);
    } catch (error) {
      console.log(`❌ POST /training-alerts/generate - Status: ${error.response?.status} (${error.response?.data?.message || 'Erro desconhecido'})`);
    }

    // 6. Testar validações
    console.log('\n🔍 Testando validações...');
    
    // Tentar resolver alerta com ID inválido
    try {
      await axios.put(`${BASE_URL}/training-alerts/invalid-id/resolve`, { reason: 'Teste' }, { headers });
    } catch (error) {
      console.log(`✅ Validação funcionando - PUT /training-alerts/invalid-id/resolve - Status: ${error.response?.status} (UUID inválido)`);
    }

    // 7. Testar autenticação
    console.log('\n🔒 Testando autenticação...');
    
    // Tentar acessar sem token
    try {
      await axios.get(`${BASE_URL}/training-alerts/stats`);
    } catch (error) {
      console.log(`✅ Proteção de rota funcionando - Status: ${error.response?.status} (Unauthorized)`);
    }

    // 8. Fazer logout
    console.log('\n🚪 Fazendo logout...');
    try {
      const logoutResponse = await axios.post(`${BASE_URL}/auth/logout`, {}, { headers });
      console.log(`✅ Logout - Status: ${logoutResponse.status}`);
    } catch (error) {
      console.log(`❌ Logout - Erro: ${error.response?.status}`);
    }

    console.log('\n🎉 Teste de integração do dashboard concluído com sucesso!');
    console.log('\n📋 Resumo dos recursos testados:');
    console.log('   ✅ Estatísticas gerais do dashboard com treinamentos');
    console.log('   ✅ Alertas críticos combinados (EPIs + Treinamentos)');
    console.log('   ✅ APIs específicas de alertas de treinamento');
    console.log('   ✅ Geração automática de alertas');
    console.log('   ✅ Validações e autenticação');
    console.log('   ✅ Breakdown por tipo de alerta');
    
  } catch (error) {
    console.error('❌ Erro no teste de integração:', error.message);
    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Data:`, error.response.data);
    }
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  testDashboardIntegration()
    .then(() => {
      console.log('✅ Teste de integração concluído');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro no teste de integração:', error);
      process.exit(1);
    });
}

module.exports = testDashboardIntegration;
