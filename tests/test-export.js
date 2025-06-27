// Script para testar a exportação de analytics
const axios = require('axios');

async function testExport() {
  try {
    // Testar exportação Excel diretamente com token válido
    console.log('📊 Testando exportação Excel...');

    // Usar um token JWT válido (você pode pegar do localStorage do navegador)
    const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImQ0NTcwYzk4LTkxZWQtNDU5My04ZGY0LWQ2ZjkyMDg5ODRkNSIsImVtYWlsIjoiZXplcXVpZWxAZ21haWwuY29tIiwidHlwZSI6ImNvbW1vbiIsImlhdCI6MTc0OTY2MzE5MSwiZXhwIjoxNzQ5NzQ5NTkxfQ.Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8';

    const exportResponse = await axios.get('http://localhost:5002/api/analytics/export/excel', {
      headers: {
        'Authorization': `Bearer ${token}`
      },
      params: {
        period: 30,
        unitId: 'd87770bf-1005-4b67-bf70-2a65b792b906'
      },
      responseType: 'blob'
    });

    console.log('✅ Exportação Excel bem-sucedida');
    console.log('📁 Tipo de conteúdo:', exportResponse.headers['content-type']);
    console.log('📏 Tamanho do arquivo:', exportResponse.data.length || exportResponse.data.size || 'N/A');
    console.log('📊 Status:', exportResponse.status);

  } catch (error) {
    console.error('❌ Erro no teste:', error.response?.data || error.message);
    console.error('❌ Status:', error.response?.status);
    console.error('❌ Headers:', error.response?.headers);
  }
}

testExport();
