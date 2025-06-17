import React, { useState, useEffect } from 'react';
import api from '../services/api';

const DebugFunctions = () => {
  const [functions, setFunctions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadFunctions = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('🔍 Carregando funções...');
      
      const response = await api.get('/functions');
      console.log('🔍 Resposta completa:', response);
      console.log('🔍 Dados da resposta:', response.data);
      console.log('🔍 Array de funções:', response.data.data);
      
      setFunctions(response.data.data || []);
    } catch (err) {
      console.error('❌ Erro ao carregar funções:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFunctions();
  }, []);

  return (
    <div style={{ padding: '20px', border: '2px solid red', margin: '20px' }}>
      <h2>🔍 Debug Functions Component</h2>
      
      <button onClick={loadFunctions} disabled={loading}>
        {loading ? 'Carregando...' : 'Recarregar Funções'}
      </button>
      
      {error && (
        <div style={{ color: 'red', margin: '10px 0' }}>
          ❌ Erro: {error}
        </div>
      )}
      
      <div style={{ margin: '20px 0' }}>
        <strong>Total de funções:</strong> {functions.length}
      </div>
      
      <div>
        <h3>Funções:</h3>
        {functions.map((func, index) => (
          <div key={func.id || index} style={{ 
            border: '1px solid #ccc', 
            padding: '10px', 
            margin: '5px 0',
            backgroundColor: '#f9f9f9'
          }}>
            <div><strong>Nome:</strong> {func.name}</div>
            <div><strong>Equipment Count:</strong> {func.equipmentCount}</div>
            <div><strong>Mandatory Count:</strong> {func.mandatoryCount}</div>
            <div><strong>Employee Count:</strong> {func.employeeCount}</div>
            <div style={{ fontSize: '12px', color: '#666' }}>
              <strong>Objeto completo:</strong> {JSON.stringify(func, null, 2)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DebugFunctions;
