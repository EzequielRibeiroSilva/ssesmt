/**
 * Logger seguro com logging condicional baseado em NODE_ENV
 * Evita exposição de dados sensíveis em produção
 */

class Logger {
  constructor() {
    this.isDevelopment = process.env.NODE_ENV === 'development';
    this.isProduction = process.env.NODE_ENV === 'production';
  }

  /**
   * Sanitiza dados sensíveis antes do log
   */
  sanitizeData(data) {
    if (!data || typeof data !== 'object') return data;

    const sensitiveFields = [
      'password', 'token', 'secret', 'key', 'authorization', 
      'jwt', 'signature', 'hash', 'salt', 'credential'
    ];

    const sanitized = { ...data };
    
    for (const field of sensitiveFields) {
      if (sanitized[field]) {
        sanitized[field] = '[REDACTED]';
      }
    }

    return sanitized;
  }

  /**
   * Log de debug - apenas em desenvolvimento
   */
  debug(message, data = null) {
    if (this.isDevelopment) {
      const sanitizedData = data ? this.sanitizeData(data) : null;
      console.log(`[DEBUG] ${message}`, sanitizedData || '');
    }
  }

  /**
   * Log de informação - sempre visível mas dados sanitizados em produção
   */
  info(message, data = null) {
    const sanitizedData = this.isProduction && data ? this.sanitizeData(data) : data;
    console.log(`[INFO] ${message}`, sanitizedData || '');
  }

  /**
   * Log de aviso - sempre visível
   */
  warn(message, data = null) {
    const sanitizedData = this.isProduction && data ? this.sanitizeData(data) : data;
    console.warn(`[WARN] ${message}`, sanitizedData || '');
  }

  /**
   * Log de erro - sempre visível mas stack trace apenas em desenvolvimento
   */
  error(message, error = null) {
    if (error && error instanceof Error) {
      console.error(`[ERROR] ${message}`, {
        message: error.message,
        stack: this.isDevelopment ? error.stack : undefined,
        code: error.code || undefined
      });
    } else {
      const sanitizedData = this.isProduction && error ? this.sanitizeData(error) : error;
      console.error(`[ERROR] ${message}`, sanitizedData || '');
    }
  }

  /**
   * Log de auditoria - sempre registrado mas dados sanitizados em produção
   */
  audit(message, data = null) {
    const sanitizedData = this.isProduction && data ? this.sanitizeData(data) : data;
    console.log(`[AUDIT] ${message}`, sanitizedData || '');
  }

  /**
   * Log de segurança - sempre registrado
   */
  security(message, data = null) {
    const sanitizedData = this.isProduction && data ? this.sanitizeData(data) : data;
    console.log(`[SECURITY] ${message}`, sanitizedData || '');
  }
}

// Exportar instância singleton
const logger = new Logger();
module.exports = logger;
