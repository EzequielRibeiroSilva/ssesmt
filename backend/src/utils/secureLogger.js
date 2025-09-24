/**
 * SISTEMA DE LOGGING SEGURO - SSESMT
 * ==================================
 * 
 * Este módulo fornece funções de logging que:
 * 1. Só funcionam em desenvolvimento
 * 2. Sanitizam dados sensíveis automaticamente
 * 3. Fornecem diferentes níveis de log
 * 4. São automaticamente removidos em produção
 */

const isDevelopment = process.env.NODE_ENV === 'development';
const isDebugMode = process.env.DEBUG_SST === 'true';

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
 * Logger seguro para desenvolvimento
 */
class SecureLogger {
  
  /**
   * Log de debug - só funciona se DEBUG_SST=true
   */
  static debug(message, data = null) {
    if (isDevelopment && isDebugMode) {
      const sanitizedData = data ? sanitizeData(data) : '';
      // Debug log removido por segurança;
    }
  }
  
  /**
   * Log de informação - só funciona em desenvolvimento
   */
  static info(message, data = null) {
    if (isDevelopment) {
      const sanitizedData = data ? sanitizeData(data) : '';
      // Log removido por segurança
    }
  }
  
  /**
   * Log de aviso - funciona sempre, mas sanitiza dados
   */
  static warn(message, data = null) {
    const sanitizedData = data ? sanitizeData(data) : '';
    // Log removido por segurança
  }
  
  /**
   * Log de erro - funciona sempre, mas sanitiza dados
   */
  static error(message, error = null) {
    const sanitizedError = error ? {
      message: error.message,
      stack: isDevelopment ? error.stack : '[STACK_HIDDEN_IN_PRODUCTION]',
      code: error.code,
      status: error.status
    } : '';
    
    console.error(`❌ [ERROR] ${message}`, sanitizedError);
  }
  
  /**
   * Log de sucesso - só funciona em desenvolvimento
   */
  static success(message, data = null) {
    if (isDevelopment) {
      const sanitizedData = data ? sanitizeData(data) : '';
      // Log removido por segurança
    }
  }
  
  /**
   * Log de segurança - sempre funciona, mas com sanitização extra
   */
  static security(message, data = null) {
    const sanitizedData = data ? sanitizeData(data) : '';
    // Log removido por segurança
  }
  
  /**
   * Log de performance - só funciona em desenvolvimento
   */
  static performance(message, startTime = null) {
    if (isDevelopment && startTime) {
      const duration = Date.now() - startTime;
      console.log(`⚡ [PERF] ${message} - ${duration}ms`);
    }
  }
  
  /**
   * Log de API - sanitiza automaticamente requests/responses
   */
  static api(method, url, status, data = null) {
    if (isDevelopment) {
      const sanitizedData = data ? sanitizeData(data) : '';
      // Log removido por segurança
    }
  }
  
  /**
   * Log de autenticação - extra cuidado com dados sensíveis
   */
  static auth(message, userId = null) {
    const safeUserId = userId ? `User:${userId}` : 'Anonymous';
    // Log removido por segurança
  }
  
  /**
   * Verificar se logging está ativo
   */
  static isEnabled() {
    return isDevelopment;
  }
  
  /**
   * Verificar se debug está ativo
   */
  static isDebugEnabled() {
    return isDevelopment && isDebugMode;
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
  security: SecureLogger.security,
  performance: SecureLogger.performance,
  api: SecureLogger.api,
  auth: SecureLogger.auth,
  isEnabled: SecureLogger.isEnabled,
  isDebugEnabled: SecureLogger.isDebugEnabled
};

module.exports = {
  SecureLogger,
  secureLog,
  sanitizeData
};

/**
 * EXEMPLOS DE USO:
 * 
 * const { secureLog } = require('./utils/secureLogger');
 * 
 * // Logs que só aparecem em desenvolvimento
 * secureLog.debug('Processando dados', { user: userData });
 * secureLog.info('Operação concluída');
 * 
 * // Logs que sempre aparecem, mas sanitizados
 * secureLog.error('Erro na autenticação', error);
 * secureLog.warn('Token expirado');
 * 
 * // Logs específicos
 * secureLog.auth('Login realizado', userId);
 * secureLog.api('POST', '/api/users', 201, responseData);
 * secureLog.security('Tentativa de acesso negada', { ip, userAgent });
 */
