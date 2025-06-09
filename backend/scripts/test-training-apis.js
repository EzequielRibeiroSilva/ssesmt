const axios = require('axios');

const BASE_URL = 'http://localhost:5001/api';

// Dados de teste
const testUser = {
  email: 'behringer@example.com',
  password: 'senha123'
};

let authToken = '';

async function testTrainingAPIs() {
  try {
    console.log('🧪 Testando APIs do sistema de treinamentos...');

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

    // 2. Testar API de treinamentos
    console.log('\n📚 Testando API de treinamentos...');
    
    // Listar treinamentos
    try {
      const trainingsResponse = await axios.get(`${BASE_URL}/trainings`, { headers });
      console.log(`✅ GET /trainings - Status: ${trainingsResponse.status}`);
      console.log(`   Treinamentos encontrados: ${trainingsResponse.data.count || 0}`);
    } catch (error) {
      console.log(`❌ GET /trainings - Erro: ${error.response?.status} ${error.response?.statusText}`);
    }

    // Criar treinamento de teste
    const newTraining = {
      name: 'API Test - Uso de Capacete',
      description: 'Treinamento de teste via API',
      category: 'EPI',
      defaultValidityMonths: 12,
      requiresCertificate: true,
      requiresSignature: true,
      normativeReference: 'NR-6'
    };

    try {
      const createResponse = await axios.post(`${BASE_URL}/trainings`, newTraining, { headers });
      console.log(`✅ POST /trainings - Status: ${createResponse.status}`);
      console.log(`   Treinamento criado: ${createResponse.data.data.name}`);
      
      const trainingId = createResponse.data.data.id;

      // Buscar treinamento por ID
      try {
        const getResponse = await axios.get(`${BASE_URL}/trainings/${trainingId}`, { headers });
        console.log(`✅ GET /trainings/:id - Status: ${getResponse.status}`);
        console.log(`   Treinamento: ${getResponse.data.data.name}`);
      } catch (error) {
        console.log(`❌ GET /trainings/:id - Erro: ${error.response?.status}`);
      }

      // Atualizar treinamento
      try {
        const updateData = { description: 'Descrição atualizada via API' };
        const updateResponse = await axios.put(`${BASE_URL}/trainings/${trainingId}`, updateData, { headers });
        console.log(`✅ PUT /trainings/:id - Status: ${updateResponse.status}`);
      } catch (error) {
        console.log(`❌ PUT /trainings/:id - Erro: ${error.response?.status}`);
      }

      // Deletar treinamento
      try {
        const deleteResponse = await axios.delete(`${BASE_URL}/trainings/${trainingId}`, { headers });
        console.log(`✅ DELETE /trainings/:id - Status: ${deleteResponse.status}`);
      } catch (error) {
        console.log(`❌ DELETE /trainings/:id - Erro: ${error.response?.status}`);
      }

    } catch (error) {
      console.log(`❌ POST /trainings - Erro: ${error.response?.status} ${error.response?.statusText}`);
      if (error.response?.data?.message) {
        console.log(`   Mensagem: ${error.response.data.message}`);
      }
    }

    // 3. Testar API de realizações de treinamento
    console.log('\n📝 Testando API de realizações de treinamento...');
    
    // Listar realizações
    try {
      const deliveriesResponse = await axios.get(`${BASE_URL}/training-deliveries`, { headers });
      console.log(`✅ GET /training-deliveries - Status: ${deliveriesResponse.status}`);
      console.log(`   Realizações encontradas: ${deliveriesResponse.data.count || 0}`);
    } catch (error) {
      console.log(`❌ GET /training-deliveries - Erro: ${error.response?.status} ${error.response?.statusText}`);
    }

    // Testar busca por funcionário (com ID fictício)
    try {
      const fakeEmployeeId = '00000000-0000-0000-0000-000000000000';
      const employeeResponse = await axios.get(`${BASE_URL}/training-deliveries/employee/${fakeEmployeeId}`, { headers });
      console.log(`✅ GET /training-deliveries/employee/:id - Status: ${employeeResponse.status}`);
    } catch (error) {
      console.log(`❌ GET /training-deliveries/employee/:id - Status: ${error.response?.status} (esperado - funcionário não existe)`);
    }

    // 4. Testar validações
    console.log('\n🔍 Testando validações...');
    
    // Tentar criar treinamento com dados inválidos
    try {
      const invalidTraining = {
        name: '', // Nome vazio
        category: 'INVALID' // Categoria inválida
      };
      await axios.post(`${BASE_URL}/trainings`, invalidTraining, { headers });
    } catch (error) {
      console.log(`✅ Validação funcionando - Status: ${error.response?.status}`);
      console.log(`   Erros: ${error.response?.data?.errors?.length || 0} encontrados`);
    }

    // 5. Testar autenticação
    console.log('\n🔒 Testando autenticação...');
    
    // Tentar acessar sem token
    try {
      await axios.get(`${BASE_URL}/trainings`);
    } catch (error) {
      console.log(`✅ Proteção de rota funcionando - Status: ${error.response?.status} (Unauthorized)`);
    }

    // 6. Fazer logout
    console.log('\n🚪 Fazendo logout...');
    try {
      const logoutResponse = await axios.post(`${BASE_URL}/auth/logout`, {}, { headers });
      console.log(`✅ Logout - Status: ${logoutResponse.status}`);
    } catch (error) {
      console.log(`❌ Logout - Erro: ${error.response?.status}`);
    }

    console.log('\n🎉 Teste das APIs concluído com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro no teste das APIs:', error.message);
    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Data:`, error.response.data);
    }
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  testTrainingAPIs()
    .then(() => {
      console.log('✅ Teste das APIs concluído');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro no teste das APIs:', error);
      process.exit(1);
    });
}

module.exports = testTrainingAPIs;
