import React, { useState } from 'react';
import secureStorage from '../utils/secureStorage';
import { login } from '../services/auth.service';

const AuthDebug = () => {
  const [debugInfo, setDebugInfo] = useState(null);
  const [loginResult, setLoginResult] = useState(null);

  const checkAuthState = () => {
    const info = {
      accessToken: secureStorage.getAccessToken(),
      refreshToken: secureStorage.getRefreshToken(),
      user: secureStorage.getUser(),
      isAuthenticated: secureStorage.isAuthenticated(),
      cookieSupport: secureStorage.testCookieSupport()
    };
    setDebugInfo(info);
  };

  const testLogin = async () => {
    try {
      const result = await login('apple@gmail.com', '123456');
      setLoginResult({ success: true, data: result });
      checkAuthState(); // Atualizar info após login
    } catch (error) {
      setLoginResult({ success: false, error: error.message });
    }
  };

  const clearAuth = () => {
    secureStorage.clearTokens();
    setDebugInfo(null);
    setLoginResult(null);
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', margin: '20px', borderRadius: '5px' }}>
      <h3>🔍 Debug de Autenticação</h3>
      
      <div style={{ marginBottom: '10px' }}>
        <button onClick={checkAuthState} style={{ marginRight: '10px' }}>
          Verificar Estado
        </button>
        <button onClick={testLogin} style={{ marginRight: '10px' }}>
          Testar Login (apple@gmail.com)
        </button>
        <button onClick={clearAuth}>
          Limpar Autenticação
        </button>
      </div>

      {debugInfo && (
        <div style={{ backgroundColor: '#f5f5f5', padding: '10px', marginBottom: '10px' }}>
          <h4>Estado Atual:</h4>
          <pre>{JSON.stringify(debugInfo, null, 2)}</pre>
        </div>
      )}

      {loginResult && (
        <div style={{ 
          backgroundColor: loginResult.success ? '#d4edda' : '#f8d7da', 
          padding: '10px',
          borderRadius: '3px'
        }}>
          <h4>Resultado do Login:</h4>
          <pre>{JSON.stringify(loginResult, null, 2)}</pre>
        </div>
      )}
    </div>
  );
};

export default AuthDebug;
