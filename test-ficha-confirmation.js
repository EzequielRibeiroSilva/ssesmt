/**
 * Script de teste para verificar se a confirmação de ficha está funcionando
 */

const axios = require('axios');

// Configuração da API
const API_BASE_URL = 'http://localhost:5001/api';

async function testFichaConfirmation() {
  try {
    console.log('🧪 Testando busca de confirmação de ficha...');
    
    // Exemplo de employeeId (substitua por um ID real do seu banco)
    const employeeId = 'EMPLOYEE_ID_AQUI';
    
    // Fazer requisição para buscar confirmação
    const response = await axios.get(`${API_BASE_URL}/confirmations/ficha/employee/${employeeId}`, {
      headers: {
        'Authorization': 'Bearer SEU_TOKEN_AQUI'
      }
    });
    
    console.log('✅ Resposta da API:', JSON.stringify(response.data, null, 2));
    
    if (response.data.found) {
      console.log('📋 Confirmação encontrada!');
      console.log('Status:', response.data.confirmation.status);
      console.log('Código:', response.data.confirmation.confirmationCode);
    } else {
      console.log('❌ Nenhuma confirmação encontrada');
    }
    
  } catch (error) {
    console.error('❌ Erro no teste:', error.response?.data || error.message);
  }
}

// Executar teste apenas se chamado diretamente
if (require.main === module) {
  console.log('⚠️  Para testar, substitua EMPLOYEE_ID_AQUI e SEU_TOKEN_AQUI pelos valores reais');
  console.log('⚠️  Execute: node test-ficha-confirmation.js');
}

module.exports = { testFichaConfirmation };
