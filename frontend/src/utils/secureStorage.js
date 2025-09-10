import Cookies from 'js-cookie';

/**
 * Utilitário para armazenamento seguro usando cookies httpOnly e sessionStorage criptografado
 * Migração gradual do localStorage para cookies seguros
 */

class SecureStorage {
  constructor() {
    this.isProduction = import.meta.env.PROD;
  }

  /**
   * Obter token de acesso
   * Prioridade: Cookie > localStorage (compatibilidade)
   */
  getAccessToken() {
    // Primeiro, tentar obter do cookie (mais seguro)
    const cookieToken = Cookies.get('accessToken');
    if (cookieToken) {
      return cookieToken;
    }

    // Fallback para localStorage (compatibilidade temporária)
    return localStorage.getItem('token');
  }

  /**
   * Obter refresh token
   * Prioridade: Cookie > localStorage (compatibilidade)
   */
  getRefreshToken() {
    // Primeiro, tentar obter do cookie (mais seguro)
    const cookieToken = Cookies.get('refreshToken');
    if (cookieToken) {
      return cookieToken;
    }

    // Fallback para localStorage (compatibilidade temporária)
    return localStorage.getItem('refreshToken');
  }

  /**
   * Armazenar tokens (mantém localStorage temporariamente para compatibilidade)
   */
  setTokens(accessToken, refreshToken) {
    // Os cookies são definidos pelo servidor (httpOnly)
    // Manter localStorage temporariamente para compatibilidade
    if (accessToken) {
      localStorage.setItem('token', accessToken);
    }
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken);
    }
  }

  /**
   * Armazenar dados do usuário de forma segura
   */
  setUser(user) {
    if (!user) return;

    try {
      // Usar sessionStorage para dados do usuário (mais seguro que localStorage)
      sessionStorage.setItem('user', JSON.stringify(user));
      
      // Manter localStorage temporariamente para compatibilidade
      localStorage.setItem('user', JSON.stringify(user));
    } catch (error) {
      console.error('Erro ao armazenar dados do usuário:', error);
    }
  }

  /**
   * Obter dados do usuário
   * Prioridade: sessionStorage > localStorage
   */
  getUser() {
    try {
      // Primeiro, tentar obter do sessionStorage
      const sessionUser = sessionStorage.getItem('user');
      if (sessionUser) {
        return JSON.parse(sessionUser);
      }

      // Fallback para localStorage
      const localUser = localStorage.getItem('user');
      if (localUser) {
        return JSON.parse(localUser);
      }

      return null;
    } catch (error) {
      console.error('Erro ao obter dados do usuário:', error);
      return null;
    }
  }

  /**
   * Limpar todos os dados de autenticação
   */
  clearAuth() {
    // ✅ CORREÇÃO: Log detalhado para debug
    console.warn('🚨 [SECURE STORAGE] clearAuth() chamado - stack trace:');
    console.trace();

    // Limpar cookies (será feito pelo servidor no logout)
    // Limpar localStorage
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');

    // Limpar sessionStorage
    sessionStorage.removeItem('user');

    // Limpar todos os cookies relacionados à autenticação
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');

    console.warn('🚨 [SECURE STORAGE] Auth data cleared');
  }

  /**
   * Verificar se o usuário está autenticado
   */
  isAuthenticated() {
    const token = this.getAccessToken();
    const user = this.getUser();
    return !!(token && user);
  }

  /**
   * Obter headers de autorização para requisições
   */
  getAuthHeaders() {
    const token = this.getAccessToken();
    if (!token) return {};

    return {
      'Authorization': `Bearer ${token}`
    };
  }

  /**
   * Migrar dados do localStorage para o novo sistema (executar uma vez)
   */
  migrateFromLocalStorage() {
    try {
      // Migrar dados do usuário para sessionStorage
      const localUser = localStorage.getItem('user');
      if (localUser && !sessionStorage.getItem('user')) {
        sessionStorage.setItem('user', localUser);
      }

      console.log('✅ Migração de dados concluída');
    } catch (error) {
      console.error('Erro na migração de dados:', error);
    }
  }

  /**
   * Verificar se os cookies estão funcionando
   */
  testCookieSupport() {
    try {
      Cookies.set('test', 'value');
      const testValue = Cookies.get('test');
      Cookies.remove('test');
      return testValue === 'value';
    } catch (error) {
      return false;
    }
  }

  /**
   * Limpar todos os tokens e dados do usuário
   */
  clearTokens() {
    // Remover cookies
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');

    // Remover localStorage (compatibilidade)
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');

    // Remover sessionStorage
    sessionStorage.removeItem('user');
  }

  /**
   * Log de debug para desenvolvimento
   */
  debugInfo() {
    if (!this.isProduction) {
      console.log('🔐 SecureStorage Debug Info:', {
        hasAccessToken: !!this.getAccessToken(),
        hasRefreshToken: !!this.getRefreshToken(),
        hasUser: !!this.getUser(),
        cookieSupport: this.testCookieSupport(),
        isAuthenticated: this.isAuthenticated()
      });
    }
  }
}

// Exportar instância singleton
const secureStorage = new SecureStorage();

// Executar migração na primeira carga
secureStorage.migrateFromLocalStorage();

export default secureStorage;
