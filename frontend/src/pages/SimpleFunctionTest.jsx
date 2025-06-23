import React, { useState } from 'react';

const SimpleFunctionTest = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const testAPI = async () => {
    try {
      setLoading(true);
      
      // Pegar token do localStorage
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Nenhum token encontrado! Faça login primeiro.');
        return;
      }

      // Fazer requisição direta
      const response = await fetch('http://localhost:5001/api/functions', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      // Log apenas em desenvolvimento
      if (process.env.NODE_ENV === 'development') {
        console.log('🔍 Resultado da API:', result);
      }
      setData(result);

    } catch (error) {
      // Log de erro apenas em desenvolvimento com detalhes
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ Erro:', error);
      }
      alert(`Erro: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>Teste Simples da API de Funções</h1>
      
      <button 
        onClick={testAPI} 
        disabled={loading}
        style={{ 
          padding: '10px 20px', 
          fontSize: '16px', 
          backgroundColor: loading ? '#ccc' : '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: loading ? 'not-allowed' : 'pointer'
        }}
      >
        {loading ? 'Carregando...' : 'Testar API'}
      </button>

      {data && (
        <div style={{ marginTop: '20px' }}>
          <h2>Resultado:</h2>
          <p><strong>Sucesso:</strong> {data.success ? 'Sim' : 'Não'}</p>
          <p><strong>Total:</strong> {data.count}</p>
          
          <h3>Funções:</h3>
          {data.data && data.data.map((func, index) => (
            <div 
              key={func.id || index} 
              style={{ 
                border: '1px solid #ddd', 
                padding: '15px', 
                margin: '10px 0',
                borderRadius: '4px',
                backgroundColor: '#f9f9f9'
              }}
            >
              <h4 style={{ margin: '0 0 10px 0', color: '#333' }}>{func.name}</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <strong>Colaboradores:</strong> {func.employeeCount || 0}
                </div>
                <div style={{ color: 'red', fontWeight: 'bold', fontSize: '18px' }}>
                  <strong>EPIs:</strong> {func.equipmentCount || 0}
                </div>
                <div>
                  <strong>Obrigatórios:</strong> {func.mandatoryCount || 0}
                </div>
                <div>
                  <strong>Risco:</strong> {func.riskLevel}
                </div>
              </div>
              
              <details style={{ marginTop: '10px' }}>
                <summary style={{ cursor: 'pointer', color: '#666' }}>Ver objeto completo</summary>
                <pre style={{ 
                  backgroundColor: '#f0f0f0', 
                  padding: '10px', 
                  borderRadius: '4px',
                  fontSize: '12px',
                  overflow: 'auto'
                }}>
                  {JSON.stringify(func, null, 2)}
                </pre>
              </details>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SimpleFunctionTest;
