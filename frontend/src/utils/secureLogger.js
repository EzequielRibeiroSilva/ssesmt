/**
 * SISTEMA DE LOGGING SEGURO - FRONTEND SSESMT
 * ===========================================
 * 
 * Este módulo fornece funções de logging que:
 * 1. Só funcionam em desenvolvimento
 * 2. Sanitizam dados sensíveis automaticamente
 * 3. São automaticamente removidos em produção via build
 * 4. Previnem vazamento de dados no console do navegador
 */

const isDevelopment = import.meta.env.MODE === 'development';
const isDebugMode = import.meta.env.VITE_DEBUG_SST === 'true';

// CORREÇÃO CRÍTICA: Logs só devem aparecer quando AMBAS as condições forem verdadeiras
const shouldLog = isDevelopment && isDebugMode;

/**
 * Sanitizar dados sensíveis antes do log
 */
function sanitizeData(data) {
  if (!data) return data;
  
  // Se for string, verificar padrões sensíveis
  if (typeof data === 'string') {
    // Mascarar tokens JWT
    if (data.match(/^eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*$/)) {
      return `${data.substring(0, 8)}...[TOKEN_MASKED]`;
    }
    
    // Mascarar emails
    if (data.includes('@')) {
      return data.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL_MASKED]');
    }
    
    // Mascarar CPFs
    if (data.match(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/)) {
      return data.replace(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/g, '[CPF_MASKED]');
    }
    
    return data;
  }
  
  // Se for objeto, sanitizar recursivamente
  if (typeof data === 'object' && data !== null) {
    const sanitized = Array.isArray(data) ? [] : {};
    
    for (const [key, value] of Object.entries(data)) {
      // Campos sensíveis que devem ser mascarados
      const sensitiveFields = [
        'password', 'senha', 'token', 'jwt', 'auth', 'bearer',
        'secret', 'key', 'cpf', 'email', 'telefone', 'phone'
      ];
      
      if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
        sanitized[key] = '[SENSITIVE_DATA_MASKED]';
      } else {
        sanitized[key] = sanitizeData(value);
      }
    }
    
    return sanitized;
  }
  
  return data;
}

/**
 * Logger seguro para frontend
 */
class SecureLogger {
  
  /**
   * Log de debug - só funciona se VITE_DEBUG_SST=true
   */
  static debug(message, data = null) {
    if (shouldLog) {
      const sanitizedData = data ? sanitizeData(data) : '';
      console.debug(`🔍 [DEBUG] ${message}`, sanitizedData);
    }
  }

  /**
   * Log de informação - só funciona em desenvolvimento
   */
  static info(message, data = null) {
    if (shouldLog) {
      const sanitizedData = data ? sanitizeData(data) : '';
      console.info(`ℹ️ [INFO] ${message}`, sanitizedData);
    }
  }

  /**
   * Log de aviso - funciona sempre, mas sanitiza dados
   */
  static warn(message, data = null) {
    if (shouldLog) {
      const sanitizedData = data ? sanitizeData(data) : '';
      console.warn(`⚠️ [WARN] ${message}`, sanitizedData);
    }
  }
  
  /**
   * Log de erro - funciona sempre, mas sanitiza dados
   */
  static error(message, error = null) {
    if (shouldLog) {
      const sanitizedError = error ? {
        message: error.message,
        stack: error.stack,
        code: error.code,
        status: error.status
      } : '';

      console.error(`❌ [ERROR] ${message}`, sanitizedError);
    }
  }
  
  /**
   * Log de sucesso - só funciona em desenvolvimento
   */
  static success(message, data = null) {
    if (shouldLog) {
      const sanitizedData = data ? sanitizeData(data) : '';
      console.log(`✅ [SUCCESS] ${message}`, sanitizedData);
    }
  }
  
  /**
   * Log de API - sanitiza automaticamente requests/responses
   */
  static api(method, url, status, data = null) {
    if (shouldLog) {
      const sanitizedData = data ? sanitizeData(data) : '';
      const statusIcon = status >= 200 && status < 300 ? '✅' : '❌';
      console.log(`${statusIcon} [API] ${method} ${url} (${status})`, sanitizedData);
    }
  }

  /**
   * Log de autenticação - extra cuidado com dados sensíveis
   */
  static auth(message, userId = null) {
    if (shouldLog) {
      const sanitizedUserId = userId ? `[USER:${String(userId).substring(0, 8)}...]` : '';
      console.log(`🔐 [AUTH] ${message}`, sanitizedUserId);
    }
  }

  /**
   * Log de componente React
   */
  static component(componentName, action, data = null) {
    if (shouldLog) {
      const sanitizedData = data ? sanitizeData(data) : '';
      console.log(`⚛️ [${componentName}] ${action}`, sanitizedData);
    }
  }

  /**
   * Log de estado/store
   */
  static state(action, oldState = null, newState = null) {
    if (shouldLog) {
      const sanitizedOld = oldState ? sanitizeData(oldState) : null;
      const sanitizedNew = newState ? sanitizeData(newState) : null;
      console.log(`🔄 [STATE] ${action}`, { old: sanitizedOld, new: sanitizedNew });
    }
  }
  
  /**
   * Verificar se logging está ativo
   */
  static isEnabled() {
    return shouldLog;
  }

  /**
   * Verificar se debug está ativo
   */
  static isDebugEnabled() {
    return shouldLog;
  }
}

/**
 * Funções de conveniência para compatibilidade
 */
const secureLog = {
  debug: SecureLogger.debug,
  info: SecureLogger.info,
  warn: SecureLogger.warn,
  error: SecureLogger.error,
  success: SecureLogger.success,
  api: SecureLogger.api,
  auth: SecureLogger.auth,
  component: SecureLogger.component,
  state: SecureLogger.state,
  isEnabled: SecureLogger.isEnabled,
  isDebugEnabled: SecureLogger.isDebugEnabled
};

export {
  SecureLogger,
  secureLog,
  sanitizeData
};

export default secureLog;

/**
 * EXEMPLOS DE USO:
 * 
 * import { secureLog } from '@/utils/secureLogger';
 * 
 * // Logs que só aparecem em desenvolvimento
 * secureLog.debug('Processando dados', { user: userData });
 * secureLog.info('Componente montado');
 * 
 * // Logs específicos
 * secureLog.auth('Login realizado', userId);
 * secureLog.api('POST', '/api/users', 201, responseData);
 * secureLog.component('UserForm', 'submit', formData);
 * secureLog.state('USER_LOGIN', oldUser, newUser);
 * 
 * // Em produção, todos esses logs são automaticamente removidos
 */
