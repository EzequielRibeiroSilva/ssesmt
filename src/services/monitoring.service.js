import * as Sentry from '@sentry/react';

/**
 * Serviço de monitoramento para o frontend
 * Integra Sentry para tracking de erros e performance
 */

class FrontendMonitoringService {
  constructor() {
    this.isInitialized = false;
    this.isProduction = import.meta.env.PROD;
    this.isDevelopment = import.meta.env.DEV;
  }

  /**
   * Inicializar Sentry
   */
  initialize() {
    if (this.isInitialized) return;

    const sentryDsn = import.meta.env.VITE_SENTRY_DSN;
    
    if (sentryDsn) {
      Sentry.init({
        dsn: sentryDsn,
        environment: import.meta.env.MODE || 'development',
        
        // Performance monitoring
        tracesSampleRate: this.isProduction ? 0.1 : 1.0,
        
        // Session replay (opcional)
        replaysSessionSampleRate: this.isProduction ? 0.01 : 0.1,
        replaysOnErrorSampleRate: 1.0,

        // Release tracking
        release: import.meta.env.VITE_APP_VERSION || '1.0.0',

        // Integrations
        integrations: [
          new Sentry.BrowserTracing({
            // Configurar roteamento
            routingInstrumentation: Sentry.reactRouterV6Instrumentation(
              React.useEffect,
              useLocation,
              useNavigationType,
              createRoutesFromChildren,
              matchRoutes
            ),
          }),
          new Sentry.Replay({
            maskAllText: true,
            blockAllMedia: true,
          }),
        ],

        // Configurações de privacidade
        beforeSend(event) {
          // Sanitizar dados sensíveis
          if (event.request) {
            if (event.request.headers) {
              delete event.request.headers.authorization;
              delete event.request.headers.cookie;
            }
          }

          // Sanitizar dados do usuário
          if (event.user) {
            delete event.user.password;
            delete event.user.token;
          }

          // Filtrar erros de desenvolvimento
          if (this.isDevelopment && event.exception) {
            const error = event.exception.values?.[0];
            if (error?.value?.includes('ResizeObserver loop limit exceeded')) {
              return null; // Ignorar este erro comum em desenvolvimento
            }
          }

          return event;
        },

        // Filtrar breadcrumbs sensíveis
        beforeBreadcrumb(breadcrumb) {
          // Não registrar cliques em elementos sensíveis
          if (breadcrumb.category === 'ui.click') {
            const target = breadcrumb.data?.target;
            if (target?.includes('password') || target?.includes('token')) {
              return null;
            }
          }

          // Não registrar navegação para páginas sensíveis
          if (breadcrumb.category === 'navigation') {
            const sensitivePages = ['/login', '/reset-password'];
            if (sensitivePages.some(page => breadcrumb.data?.to?.includes(page))) {
              breadcrumb.data = { ...breadcrumb.data, to: '[REDACTED]' };
            }
          }

          return breadcrumb;
        }
      });

      this.isInitialized = true;
      console.log('Frontend monitoring initialized');
    } else {
      console.warn('Sentry DSN not configured - frontend monitoring disabled');
    }
  }

  /**
   * Capturar erro
   */
  captureError(error, context = {}) {
    if (this.isInitialized) {
      Sentry.withScope((scope) => {
        if (context.user) {
          scope.setUser({
            id: context.user.id,
            email: context.user.email,
            type: context.user.type
          });
        }

        if (context.extra) {
          scope.setContext('extra', context.extra);
        }

        if (context.tags) {
          Object.entries(context.tags).forEach(([key, value]) => {
            scope.setTag(key, value);
          });
        }

        Sentry.captureException(error);
      });
    }

    // Log local em desenvolvimento
    if (this.isDevelopment) {
      console.error('Error captured:', error, context);
    }
  }

  /**
   * Capturar evento customizado
   */
  captureEvent(message, level = 'info', context = {}) {
    if (this.isInitialized) {
      Sentry.withScope((scope) => {
        scope.setLevel(level);
        
        if (context.user) {
          scope.setUser(context.user);
        }

        if (context.tags) {
          Object.entries(context.tags).forEach(([key, value]) => {
            scope.setTag(key, value);
          });
        }

        if (context.extra) {
          scope.setContext('extra', context.extra);
        }

        Sentry.captureMessage(message, level);
      });
    }

    if (this.isDevelopment) {
      console.log(`[${level.toUpperCase()}] ${message}`, context);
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
   * Adicionar breadcrumb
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
   * Iniciar transação de performance
   */
  startTransaction(name, operation = 'navigation') {
    if (this.isInitialized) {
      return Sentry.startTransaction({
        name,
        op: operation
      });
    }
    return null;
  }

  /**
   * Capturar métricas de performance
   */
  capturePerformance(name, value, unit = 'millisecond') {
    if (this.isInitialized) {
      this.addBreadcrumb(`Performance: ${name}`, 'performance', 'info', {
        value,
        unit
      });
    }

    if (this.isDevelopment) {
      console.log(`Performance: ${name} = ${value}${unit}`);
    }
  }

  /**
   * Wrapper para componentes React
   */
  withErrorBoundary(Component, options = {}) {
    if (!this.isInitialized) return Component;

    return Sentry.withErrorBoundary(Component, {
      fallback: ({ error, resetError }) => (
        <div className="error-boundary">
          <h2>Algo deu errado</h2>
          <p>Ocorreu um erro inesperado. Nossa equipe foi notificada.</p>
          <button onClick={resetError}>Tentar novamente</button>
          {this.isDevelopment && (
            <details>
              <summary>Detalhes do erro (desenvolvimento)</summary>
              <pre>{error.toString()}</pre>
            </details>
          )}
        </div>
      ),
      ...options
    });
  }

  /**
   * Hook para capturar erros em componentes funcionais
   */
  useErrorHandler() {
    return (error, errorInfo) => {
      this.captureError(error, {
        extra: errorInfo,
        tags: { component: 'react' }
      });
    };
  }

  /**
   * Status do monitoramento
   */
  getStatus() {
    return {
      initialized: this.isInitialized,
      environment: import.meta.env.MODE,
      sentryConfigured: !!import.meta.env.VITE_SENTRY_DSN
    };
  }
}

// Exportar instância singleton
const frontendMonitoring = new FrontendMonitoringService();

export default frontendMonitoring;
