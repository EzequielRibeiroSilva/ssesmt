const axios = require('axios');
const fs = require('fs');

async function testPDFEndpoint() {
  try {
    console.log('🧪 Testando endpoint de geração de PDF...');
    
    // Configurar token de autenticação (substitua pelo token real)
    const token = 'SEU_TOKEN_AQUI'; // Você precisa obter um token válido
    
    // ID do funcionário para teste (substitua por um ID real)
    const employeeId = 1; // Substitua por um ID real
    
    const response = await axios.get(`http://localhost:5002/api/epi/delivery/employee/${employeeId}/generate-pdf`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      responseType: 'blob'
    });
    
    // Salvar PDF para teste
    fs.writeFileSync('teste-ficha-epi.pdf', response.data);
    console.log('✅ PDF gerado com sucesso! Arquivo salvo como teste-ficha-epi.pdf');
    
  } catch (error) {
    console.error('❌ Erro ao testar endpoint:', error.response?.data || error.message);
    
    if (error.response?.status === 401) {
      console.log('🔐 Erro de autenticação - verifique o token');
    } else if (error.response?.status === 404) {
      console.log('👤 Funcionário não encontrado - verifique o ID');
    }
  }
}

// Executar teste
testPDFEndpoint();
