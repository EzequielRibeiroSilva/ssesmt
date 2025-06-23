const axios = require('axios');
const { performance } = require('perf_hooks');

// Configurações de monitoramento para produção
const PRODUCTION_CONFIG = {
  baseUrl: process.env.PRODUCTION_URL || 'https://api.ssesmt.com.br',
  healthCheckInterval: 5 * 60 * 1000, // 5 minutos
  alertThresholds: {
    responseTime: 2000, // 2 segundos
    errorRate: 5, // 5%
    memoryUsage: 80 // 80%
  },
  webhooks: {
    slack: process.env.SLACK_WEBHOOK_URL,
    discord: process.env.DISCORD_WEBHOOK_URL
  }
};

class ProductionMonitor {
  constructor() {
    this.metrics = {
      requests: 0,
      errors: 0,
      totalResponseTime: 0,
      lastCheck: new Date()
    };
    this.isRunning = false;
  }

  // Verificação de saúde dos endpoints críticos
  async healthCheck() {
    const endpoints = [
      '/api/auth/health',
      '/api/employees',
      '/api/equipment',
      '/api/units',
      '/api/companies',
      '/api/analytics/dashboard'
    ];

    const results = [];
    
    for (const endpoint of endpoints) {
      const start = performance.now();
      try {
        const response = await axios.get(`${PRODUCTION_CONFIG.baseUrl}${endpoint}`, {
          timeout: 10000,
          headers: {
            'User-Agent': 'SSESMT-Monitor/1.0'
          }
        });
        
        const responseTime = performance.now() - start;
        
        results.push({
          endpoint,
          status: 'OK',
          responseTime: Math.round(responseTime),
          statusCode: response.status
        });
        
        this.metrics.requests++;
        this.metrics.totalResponseTime += responseTime;
        
      } catch (error) {
        const responseTime = performance.now() - start;
        
        results.push({
          endpoint,
          status: 'ERROR',
          responseTime: Math.round(responseTime),
          error: error.message,
          statusCode: error.response?.status || 0
        });
        
        this.metrics.errors++;
        this.metrics.requests++;
      }
    }
    
    return results;
  }

  // Verificar métricas do sistema
  getSystemMetrics() {
    const memUsage = process.memoryUsage();
    const uptime = process.uptime();
    
    return {
      memory: {
        used: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
        total: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
        percentage: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100)
      },
      uptime: Math.round(uptime),
      errorRate: this.metrics.requests > 0 ? 
        Math.round((this.metrics.errors / this.metrics.requests) * 100) : 0,
      avgResponseTime: this.metrics.requests > 0 ? 
        Math.round(this.metrics.totalResponseTime / this.metrics.requests) : 0
    };
  }

  // Enviar alerta
  async sendAlert(type, message, data = {}) {
    const alert = {
      timestamp: new Date().toISOString(),
      type,
      message,
      data,
      environment: 'production'
    };

    console.error(`🚨 ALERTA ${type.toUpperCase()}: ${message}`, data);

    // Enviar para Slack se configurado
    if (PRODUCTION_CONFIG.webhooks.slack) {
      try {
        await axios.post(PRODUCTION_CONFIG.webhooks.slack, {
          text: `🚨 SSESMT PRODUÇÃO - ${type.toUpperCase()}`,
          attachments: [{
            color: 'danger',
            fields: [
              { title: 'Mensagem', value: message, short: false },
              { title: 'Timestamp', value: alert.timestamp, short: true },
              { title: 'Dados', value: JSON.stringify(data, null, 2), short: false }
            ]
          }]
        });
      } catch (error) {
        console.error('Erro ao enviar alerta para Slack:', error.message);
      }
    }

    // Salvar alerta em arquivo de log
    const fs = require('fs');
    const logFile = 'production-alerts.log';
    fs.appendFileSync(logFile, JSON.stringify(alert) + '\n');
  }

  // Verificar se há problemas que requerem alerta
  async checkAlerts(healthResults, systemMetrics) {
    const { alertThresholds } = PRODUCTION_CONFIG;

    // Verificar tempo de resposta
    const slowEndpoints = healthResults.filter(r => 
      r.responseTime > alertThresholds.responseTime
    );
    
    if (slowEndpoints.length > 0) {
      await this.sendAlert('PERFORMANCE', 
        `${slowEndpoints.length} endpoints com resposta lenta`, 
        { endpoints: slowEndpoints }
      );
    }

    // Verificar erros
    const errorEndpoints = healthResults.filter(r => r.status === 'ERROR');
    
    if (errorEndpoints.length > 0) {
      await this.sendAlert('ERROR', 
        `${errorEndpoints.length} endpoints com erro`, 
        { endpoints: errorEndpoints }
      );
    }

    // Verificar taxa de erro geral
    if (systemMetrics.errorRate > alertThresholds.errorRate) {
      await this.sendAlert('HIGH_ERROR_RATE', 
        `Taxa de erro alta: ${systemMetrics.errorRate}%`, 
        systemMetrics
      );
    }

    // Verificar uso de memória
    if (systemMetrics.memory.percentage > alertThresholds.memoryUsage) {
      await this.sendAlert('HIGH_MEMORY', 
        `Uso de memória alto: ${systemMetrics.memory.percentage}%`, 
        systemMetrics.memory
      );
    }
  }

  // Executar ciclo de monitoramento
  async runMonitoringCycle() {
    try {
      console.log(`🔍 Executando verificação de saúde - ${new Date().toISOString()}`);
      
      const healthResults = await this.healthCheck();
      const systemMetrics = this.getSystemMetrics();
      
      // Verificar se há alertas necessários
      await this.checkAlerts(healthResults, systemMetrics);
      
      // Log de status
      const okEndpoints = healthResults.filter(r => r.status === 'OK').length;
      const totalEndpoints = healthResults.length;
      
      console.log(`✅ Status: ${okEndpoints}/${totalEndpoints} endpoints OK`);
      console.log(`📊 Métricas: ${systemMetrics.avgResponseTime}ms avg, ${systemMetrics.errorRate}% errors, ${systemMetrics.memory.percentage}% memory`);
      
      this.metrics.lastCheck = new Date();
      
    } catch (error) {
      console.error('❌ Erro no ciclo de monitoramento:', error);
      await this.sendAlert('MONITOR_ERROR', 
        'Erro no sistema de monitoramento', 
        { error: error.message }
      );
    }
  }

  // Iniciar monitoramento
  start() {
    if (this.isRunning) {
      console.log('⚠️ Monitoramento já está em execução');
      return;
    }

    this.isRunning = true;
    console.log(`🚀 Iniciando monitoramento de produção - Intervalo: ${PRODUCTION_CONFIG.healthCheckInterval / 1000}s`);
    
    // Executar primeira verificação imediatamente
    this.runMonitoringCycle();
    
    // Configurar intervalo
    this.interval = setInterval(() => {
      this.runMonitoringCycle();
    }, PRODUCTION_CONFIG.healthCheckInterval);
  }

  // Parar monitoramento
  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.isRunning = false;
    console.log('🛑 Monitoramento parado');
  }

  // Obter relatório de status
  getStatusReport() {
    const systemMetrics = this.getSystemMetrics();
    
    return {
      status: 'running',
      lastCheck: this.metrics.lastCheck,
      metrics: {
        totalRequests: this.metrics.requests,
        totalErrors: this.metrics.errors,
        errorRate: systemMetrics.errorRate,
        avgResponseTime: systemMetrics.avgResponseTime,
        memory: systemMetrics.memory,
        uptime: systemMetrics.uptime
      },
      isRunning: this.isRunning
    };
  }
}

// Exportar para uso em produção
module.exports = ProductionMonitor;

// Se executado diretamente, iniciar monitoramento
if (require.main === module) {
  const monitor = new ProductionMonitor();
  monitor.start();
  
  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n🛑 Recebido SIGINT, parando monitoramento...');
    monitor.stop();
    process.exit(0);
  });
}
