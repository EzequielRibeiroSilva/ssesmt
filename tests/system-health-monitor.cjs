#!/usr/bin/env node

/**
 * Sistema de Monitoramento de Saúde SSESMT
 * Monitora backend, frontend, banco de dados e performance geral
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const util = require('util');

const execAsync = util.promisify(exec);

class SystemHealthMonitor {
  constructor() {
    this.config = {
      backend: {
        url: 'http://localhost:5001',
        healthEndpoint: '/api/backup/health',
        timeout: 5000
      },
      frontend: {
        url: 'http://localhost:5173',
        timeout: 5000
      },
      database: {
        host: 'localhost',
        port: 5432,
        database: 'ssesmt'
      },
      logFile: path.join(__dirname, 'logs', 'system-health.log'),
      alertThresholds: {
        responseTime: 2000, // ms
        cpuUsage: 80, // %
        memoryUsage: 85, // %
        diskUsage: 90 // %
      }
    };

    this.ensureLogDirectory();
  }

  ensureLogDirectory() {
    const logDir = path.dirname(this.config.logFile);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
  }

  log(level, message, data = null) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      data
    };

    const logLine = JSON.stringify(logEntry) + '\n';
    
    try {
      fs.appendFileSync(this.config.logFile, logLine);
      console.log(`[${timestamp}] [${level}] ${message}`);
      if (data) {
        console.log('Data:', JSON.stringify(data, null, 2));
      }
    } catch (error) {
      console.error('Erro ao escrever log:', error);
    }
  }

  async checkBackendHealth() {
    try {
      const startTime = Date.now();
      
      // Teste básico de conectividade
      const response = await axios.get(this.config.backend.url, {
        timeout: this.config.backend.timeout
      });
      
      const responseTime = Date.now() - startTime;
      
      const health = {
        status: 'healthy',
        responseTime,
        httpStatus: response.status,
        timestamp: new Date().toISOString()
      };

      if (responseTime > this.config.alertThresholds.responseTime) {
        health.status = 'warning';
        health.warning = `Tempo de resposta alto: ${responseTime}ms`;
      }

      this.log('INFO', 'Backend health check', health);
      return health;

    } catch (error) {
      const health = {
        status: 'error',
        error: error.message,
        timestamp: new Date().toISOString()
      };

      this.log('ERROR', 'Backend health check failed', health);
      return health;
    }
  }

  async checkFrontendHealth() {
    try {
      const startTime = Date.now();
      
      const response = await axios.get(this.config.frontend.url, {
        timeout: this.config.frontend.timeout
      });
      
      const responseTime = Date.now() - startTime;
      
      const health = {
        status: 'healthy',
        responseTime,
        httpStatus: response.status,
        timestamp: new Date().toISOString()
      };

      if (responseTime > this.config.alertThresholds.responseTime) {
        health.status = 'warning';
        health.warning = `Tempo de resposta alto: ${responseTime}ms`;
      }

      this.log('INFO', 'Frontend health check', health);
      return health;

    } catch (error) {
      const health = {
        status: 'error',
        error: error.message,
        timestamp: new Date().toISOString()
      };

      this.log('ERROR', 'Frontend health check failed', health);
      return health;
    }
  }

  async checkDatabaseHealth() {
    try {
      const { stdout } = await execAsync(
        `pg_isready -h ${this.config.database.host} -p ${this.config.database.port} -d ${this.config.database.database}`
      );

      const health = {
        status: 'healthy',
        message: stdout.trim(),
        timestamp: new Date().toISOString()
      };

      this.log('INFO', 'Database health check', health);
      return health;

    } catch (error) {
      const health = {
        status: 'error',
        error: error.message,
        timestamp: new Date().toISOString()
      };

      this.log('ERROR', 'Database health check failed', health);
      return health;
    }
  }

  async checkSystemResources() {
    try {
      // CPU e Memória
      const { stdout: topOutput } = await execAsync('top -l 1 | head -10');
      
      // Processos Node.js
      const { stdout: nodeProcesses } = await execAsync(
        'ps aux | grep -E "(node|vite)" | grep -v grep'
      );

      // Uso de disco
      const { stdout: diskUsage } = await execAsync('df -h');

      const resources = {
        timestamp: new Date().toISOString(),
        system: topOutput,
        nodeProcesses: nodeProcesses,
        diskUsage: diskUsage
      };

      this.log('INFO', 'System resources check', resources);
      return resources;

    } catch (error) {
      this.log('ERROR', 'System resources check failed', { error: error.message });
      return { error: error.message };
    }
  }

  async checkPortsStatus() {
    try {
      const ports = [5001, 5173, 5432];
      const portStatus = {};

      for (const port of ports) {
        try {
          const { stdout } = await execAsync(`lsof -i :${port}`);
          portStatus[port] = {
            status: 'in_use',
            details: stdout.trim()
          };
        } catch (error) {
          portStatus[port] = {
            status: 'free',
            details: 'Port not in use'
          };
        }
      }

      this.log('INFO', 'Ports status check', portStatus);
      return portStatus;

    } catch (error) {
      this.log('ERROR', 'Ports status check failed', { error: error.message });
      return { error: error.message };
    }
  }

  async runFullHealthCheck() {
    this.log('INFO', '🏥 Iniciando verificação completa de saúde do sistema');

    const results = {
      timestamp: new Date().toISOString(),
      backend: await this.checkBackendHealth(),
      frontend: await this.checkFrontendHealth(),
      database: await this.checkDatabaseHealth(),
      resources: await this.checkSystemResources(),
      ports: await this.checkPortsStatus()
    };

    // Calcular score geral de saúde
    let healthScore = 100;
    const issues = [];

    if (results.backend.status === 'error') {
      healthScore -= 30;
      issues.push('Backend não está respondendo');
    } else if (results.backend.status === 'warning') {
      healthScore -= 15;
      issues.push('Backend com performance degradada');
    }

    if (results.frontend.status === 'error') {
      healthScore -= 25;
      issues.push('Frontend não está respondendo');
    } else if (results.frontend.status === 'warning') {
      healthScore -= 10;
      issues.push('Frontend com performance degradada');
    }

    if (results.database.status === 'error') {
      healthScore -= 35;
      issues.push('Banco de dados não está acessível');
    }

    results.overallHealth = {
      score: Math.max(0, healthScore),
      status: healthScore >= 80 ? 'healthy' : healthScore >= 60 ? 'warning' : 'critical',
      issues
    };

    this.log('INFO', '✅ Verificação de saúde concluída', {
      score: results.overallHealth.score,
      status: results.overallHealth.status,
      issues: results.overallHealth.issues
    });

    return results;
  }

  async generateReport() {
    const results = await this.runFullHealthCheck();
    
    const reportPath = path.join(__dirname, 'logs', `health-report-${Date.now()}.json`);
    fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));
    
    console.log(`\n📊 Relatório de saúde salvo em: ${reportPath}`);
    console.log(`🏥 Score geral: ${results.overallHealth.score}/100 (${results.overallHealth.status})`);
    
    if (results.overallHealth.issues.length > 0) {
      console.log('⚠️  Problemas identificados:');
      results.overallHealth.issues.forEach(issue => console.log(`   - ${issue}`));
    }

    return results;
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  const monitor = new SystemHealthMonitor();
  
  const command = process.argv[2] || 'report';
  
  switch (command) {
    case 'backend':
      monitor.checkBackendHealth();
      break;
    case 'frontend':
      monitor.checkFrontendHealth();
      break;
    case 'database':
      monitor.checkDatabaseHealth();
      break;
    case 'resources':
      monitor.checkSystemResources();
      break;
    case 'ports':
      monitor.checkPortsStatus();
      break;
    case 'report':
    default:
      monitor.generateReport();
      break;
  }
}

module.exports = SystemHealthMonitor;
