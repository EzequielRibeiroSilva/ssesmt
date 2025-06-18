const Sentry = require('@sentry/node');
const { ProfilingIntegration } = require('@sentry/profiling-node');
const logger = require('../utils/logger');

/**
 * Serviço de monitoramento e observabilidade
 * Integra Sentry para tracking de erros e performance
 */

class MonitoringService {
  constructor() {
    this.isInitialized = false;
    this.isProduction = process.env.NODE_ENV === 'production';
    this.isDevelopment = process.env.NODE_ENV === 'development';
  }

  /**
   * Inicializar Sentry
   */
  initialize() {
    if (this.isInitialized) return;

    // Configurar Sentry apenas se DSN estiver configurado
    const sentryDsn = process.env.SENTRY_DSN;
    
    if (sentryDsn) {
      Sentry.init({
        dsn: sentryDsn,
        environment: process.env.NODE_ENV || 'development',
        
        // Performance monitoring
        tracesSampleRate: this.isProduction ? 0.1 : 1.0, // 10% em produção, 100% em dev
        
        // Profiling
        profilesSampleRate: this.isProduction ? 0.1 : 1.0,
        integrations: [
          new ProfilingIntegration(),
        ],

        // Release tracking
        release: process.env.APP_VERSION || '1.0.0',

        // Configurações de privacidade
        beforeSend(event) {
          // Sanitizar dados sensíveis
          if (event.request) {
            // Remover headers sensíveis
            if (event.request.headers) {
              delete event.request.headers.authorization;
              delete event.request.headers.cookie;
              delete event.request.headers['x-api-key'];
            }

            // Sanitizar query parameters
            if (event.request.query_string) {
              event.request.query_string = event.request.query_string
                .replace(/password=[^&]*/gi, 'password=[REDACTED]')
                .replace(/token=[^&]*/gi, 'token=[REDACTED]');
            }
          }

          // Sanitizar dados do usuário
          if (event.user) {
            delete event.user.password;
            delete event.user.token;
          }

          return event;
        },

        // Filtrar breadcrumbs sensíveis
        beforeBreadcrumb(breadcrumb) {
          if (breadcrumb.category === 'http') {
            // Não registrar requisições para endpoints sensíveis
            const sensitiveEndpoints = ['/auth/login', '/auth/refresh-token'];
            if (sensitiveEndpoints.some(endpoint => breadcrumb.data?.url?.includes(endpoint))) {
              return null;
            }
          }
          return breadcrumb;
        }
      });

      this.isInitialized = true;
      logger.info('Sentry monitoring initialized');
    } else {
      logger.warn('Sentry DSN not configured - monitoring disabled');
    }
  }

  /**
   * Capturar erro
   */
  captureError(error, context = {}) {
    if (this.isInitialized) {
      Sentry.withScope((scope) => {
        // Adicionar contexto
        if (context.user) {
          scope.setUser({
            id: context.user.id,
            email: context.user.email,
            type: context.user.type
          });
        }

        if (context.request) {
          scope.setTag('endpoint', context.request.path);
          scope.setTag('method', context.request.method);
          scope.setContext('request', {
            url: context.request.url,
            method: context.request.method,
            ip: context.request.ip,
            userAgent: context.request.get('User-Agent')
          });
        }

        if (context.extra) {
          scope.setContext('extra', context.extra);
        }

        Sentry.captureException(error);
      });
    }

    // Sempre logar localmente também
    logger.error('Error captured', { error: error.message, context });
  }

  /**
   * Capturar evento de segurança
   */
  captureSecurityEvent(event, details = {}) {
    const securityEvent = {
      type: 'security',
      event,
      details,
      timestamp: new Date().toISOString()
    };

    if (this.isInitialized) {
      Sentry.withScope((scope) => {
        scope.setLevel('warning');
        scope.setTag('security', true);
        scope.setTag('event_type', event);
        scope.setContext('security_details', details);
        
        Sentry.captureMessage(`Security Event: ${event}`, 'warning');
      });
    }

    logger.security('Security event captured', securityEvent);
  }

  /**
   * Monitorar performance de operação
   */
  startTransaction(name, operation = 'http') {
    if (this.isInitialized) {
      return Sentry.startTransaction({
        name,
        op: operation
      });
    }
    return null;
  }

  /**
   * Adicionar breadcrumb personalizado
   */
  addBreadcrumb(message, category = 'custom', level = 'info', data = {}) {
    if (this.isInitialized) {
      Sentry.addBreadcrumb({
        message,
        category,
        level,
        data
      });
    }
  }

  /**
   * Configurar contexto do usuário
   */
  setUserContext(user) {
    if (this.isInitialized && user) {
      Sentry.setUser({
        id: user.id,
        email: user.email,
        type: user.type,
        company: user.company?.name
      });
    }
  }

  /**
   * Limpar contexto do usuário
   */
  clearUserContext() {
    if (this.isInitialized) {
      Sentry.setUser(null);
    }
  }

  /**
   * Capturar métricas customizadas
   */
  captureMetric(name, value, unit = 'none', tags = {}) {
    if (this.isInitialized) {
      // Sentry metrics (se disponível na versão)
      try {
        Sentry.metrics.gauge(name, value, { unit, tags });
      } catch (error) {
        // Fallback para evento customizado
        Sentry.addBreadcrumb({
          message: `Metric: ${name}`,
          category: 'metric',
          data: { value, unit, tags }
        });
      }
    }

    logger.info('Metric captured', { name, value, unit, tags });
  }

  /**
   * Middleware para Express
   */
  getRequestHandler() {
    if (this.isInitialized) {
      return Sentry.Handlers.requestHandler();
    }
    return (req, res, next) => next();
  }

  /**
   * Middleware de erro para Express
   */
  getErrorHandler() {
    if (this.isInitialized) {
      return Sentry.Handlers.errorHandler();
    }
    return (error, req, res, next) => next(error);
  }

  /**
   * Flush pendente (útil antes de shutdown)
   */
  async flush(timeout = 2000) {
    if (this.isInitialized) {
      await Sentry.flush(timeout);
    }
  }

  /**
   * Status do monitoramento
   */
  getStatus() {
    return {
      initialized: this.isInitialized,
      environment: process.env.NODE_ENV,
      sentryConfigured: !!process.env.SENTRY_DSN
    };
  }
}

// Exportar instância singleton
const monitoringService = new MonitoringService();

module.exports = monitoringService;
