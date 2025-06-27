#!/usr/bin/env node

/**
 * Testes Automatizados para Endpoints Críticos SSESMT
 * Testa login, carregamento de dados e funcionalidades essenciais
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

class CriticalEndpointTester {
  constructor() {
    this.baseURL = 'http://localhost:5002/api';
    this.timeout = 10000;
    this.testResults = [];
    this.authToken = null;
    
    // Credenciais de teste
    this.testCredentials = {
      email: 'behringer@example.com',
      password: '123456'
    };
  }

  log(message, data = null) {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${message}`);
    if (data) {
      console.log(JSON.stringify(data, null, 2));
    }
  }

  async runTest(testName, testFunction) {
    const startTime = Date.now();
    
    try {
      this.log(`🧪 Executando teste: ${testName}`);
      
      const result = await testFunction();
      const duration = Date.now() - startTime;
      
      const testResult = {
        name: testName,
        status: 'PASSED',
        duration,
        timestamp: new Date().toISOString(),
        result
      };
      
      this.testResults.push(testResult);
      this.log(`✅ ${testName} - PASSOU (${duration}ms)`);
      
      return testResult;
      
    } catch (error) {
      const duration = Date.now() - startTime;
      
      const testResult = {
        name: testName,
        status: 'FAILED',
        duration,
        timestamp: new Date().toISOString(),
        error: error.message,
        stack: error.stack
      };
      
      this.testResults.push(testResult);
      this.log(`❌ ${testName} - FALHOU (${duration}ms): ${error.message}`);
      
      return testResult;
    }
  }

  async testLogin() {
    const response = await axios.post(`${this.baseURL}/auth/login`, this.testCredentials, {
      timeout: this.timeout
    });

    if (response.status !== 200) {
      throw new Error(`Status esperado 200, recebido ${response.status}`);
    }

    if (!response.data.accessToken) {
      throw new Error('Token não retornado no login');
    }

    if (!response.data.user) {
      throw new Error('Dados do usuário não retornados no login');
    }

    this.authToken = response.data.accessToken;
    
    return {
      status: response.status,
      hasToken: !!response.data.accessToken,
      hasUser: !!response.data.user,
      userEmail: response.data.user?.email
    };
  }

  async testLoadEmployees() {
    if (!this.authToken) {
      throw new Error('Token de autenticação não disponível');
    }

    const response = await axios.get(`${this.baseURL}/employees`, {
      headers: {
        'Authorization': `Bearer ${this.authToken}`
      },
      timeout: this.timeout
    });

    if (response.status !== 200) {
      throw new Error(`Status esperado 200, recebido ${response.status}`);
    }

    const employees = response.data;
    
    return {
      status: response.status,
      count: Array.isArray(employees) ? employees.length : 0,
      isArray: Array.isArray(employees),
      hasData: employees && employees.length > 0
    };
  }

  async testLoadSectors() {
    if (!this.authToken) {
      throw new Error('Token de autenticação não disponível');
    }

    const response = await axios.get(`${this.baseURL}/sectors`, {
      headers: {
        'Authorization': `Bearer ${this.authToken}`
      },
      timeout: this.timeout
    });

    if (response.status !== 200) {
      throw new Error(`Status esperado 200, recebido ${response.status}`);
    }

    const sectors = response.data;
    
    return {
      status: response.status,
      count: Array.isArray(sectors) ? sectors.length : 0,
      isArray: Array.isArray(sectors),
      hasData: sectors && sectors.length > 0
    };
  }

  async testLoadUnits() {
    if (!this.authToken) {
      throw new Error('Token de autenticação não disponível');
    }

    const response = await axios.get(`${this.baseURL}/units`, {
      headers: {
        'Authorization': `Bearer ${this.authToken}`
      },
      timeout: this.timeout
    });

    if (response.status !== 200) {
      throw new Error(`Status esperado 200, recebido ${response.status}`);
    }

    const units = response.data;
    
    return {
      status: response.status,
      count: Array.isArray(units) ? units.length : 0,
      isArray: Array.isArray(units),
      hasData: units && units.length > 0
    };
  }

  async testBackendHealth() {
    // Teste simples de conectividade
    const response = await axios.get(`${this.baseURL}/../`, {
      timeout: this.timeout
    });

    return {
      status: response.status,
      responseTime: Date.now()
    };
  }

  async testDatabaseConnection() {
    if (!this.authToken) {
      throw new Error('Token de autenticação não disponível');
    }

    // Teste uma query simples que deve funcionar
    const response = await axios.get(`${this.baseURL}/backup/health`, {
      headers: {
        'Authorization': `Bearer ${this.authToken}`
      },
      timeout: this.timeout
    });

    return {
      status: response.status,
      connected: response.status === 200
    };
  }

  async runAllTests() {
    this.log('🚀 Iniciando testes de endpoints críticos');
    
    const tests = [
      { name: 'Backend Health Check', fn: () => this.testBackendHealth() },
      { name: 'Login Authentication', fn: () => this.testLogin() },
      { name: 'Load Employees', fn: () => this.testLoadEmployees() },
      { name: 'Load Sectors', fn: () => this.testLoadSectors() },
      { name: 'Load Units', fn: () => this.testLoadUnits() },
      { name: 'Database Connection', fn: () => this.testDatabaseConnection() }
    ];

    for (const test of tests) {
      await this.runTest(test.name, test.fn);
      // Pequena pausa entre testes
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return this.generateReport();
  }

  generateReport() {
    const totalTests = this.testResults.length;
    const passedTests = this.testResults.filter(t => t.status === 'PASSED').length;
    const failedTests = this.testResults.filter(t => t.status === 'FAILED').length;
    const successRate = totalTests > 0 ? (passedTests / totalTests * 100).toFixed(2) : 0;

    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        total: totalTests,
        passed: passedTests,
        failed: failedTests,
        successRate: `${successRate}%`
      },
      tests: this.testResults
    };

    // Salvar relatório
    const reportPath = path.join(__dirname, 'logs', `test-report-${Date.now()}.json`);
    
    // Criar diretório se não existir
    const logDir = path.dirname(reportPath);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    this.log('📊 RELATÓRIO DE TESTES');
    this.log(`Total: ${totalTests} | Passou: ${passedTests} | Falhou: ${failedTests} | Taxa de Sucesso: ${successRate}%`);
    this.log(`📄 Relatório salvo em: ${reportPath}`);

    if (failedTests > 0) {
      this.log('❌ TESTES QUE FALHARAM:');
      this.testResults
        .filter(t => t.status === 'FAILED')
        .forEach(test => {
          this.log(`   - ${test.name}: ${test.error}`);
        });
    }

    return report;
  }

  async runLoadTest(endpoint, concurrent = 5, requests = 20) {
    this.log(`🔥 Executando teste de carga: ${endpoint} (${concurrent} concurrent, ${requests} total)`);
    
    if (!this.authToken) {
      await this.testLogin();
    }

    const startTime = Date.now();
    const results = [];
    
    const makeRequest = async () => {
      const reqStart = Date.now();
      try {
        const response = await axios.get(`${this.baseURL}${endpoint}`, {
          headers: {
            'Authorization': `Bearer ${this.authToken}`
          },
          timeout: this.timeout
        });
        
        return {
          status: response.status,
          responseTime: Date.now() - reqStart,
          success: true
        };
      } catch (error) {
        return {
          status: error.response?.status || 0,
          responseTime: Date.now() - reqStart,
          success: false,
          error: error.message
        };
      }
    };

    // Executar requests em lotes concorrentes
    for (let i = 0; i < requests; i += concurrent) {
      const batch = [];
      for (let j = 0; j < concurrent && (i + j) < requests; j++) {
        batch.push(makeRequest());
      }
      
      const batchResults = await Promise.all(batch);
      results.push(...batchResults);
      
      // Pequena pausa entre lotes
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    const totalTime = Date.now() - startTime;
    const successfulRequests = results.filter(r => r.success).length;
    const avgResponseTime = results.reduce((sum, r) => sum + r.responseTime, 0) / results.length;

    const loadTestResult = {
      endpoint,
      totalRequests: requests,
      successfulRequests,
      failedRequests: requests - successfulRequests,
      successRate: `${(successfulRequests / requests * 100).toFixed(2)}%`,
      totalTime,
      averageResponseTime: Math.round(avgResponseTime),
      requestsPerSecond: Math.round(requests / (totalTime / 1000))
    };

    this.log('🔥 RESULTADO DO TESTE DE CARGA:', loadTestResult);
    
    return loadTestResult;
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  const tester = new CriticalEndpointTester();
  
  const command = process.argv[2] || 'all';
  
  switch (command) {
    case 'login':
      tester.runTest('Login Test', () => tester.testLogin());
      break;
    case 'employees':
      tester.runTest('Login Test', () => tester.testLogin())
        .then(() => tester.runTest('Employees Test', () => tester.testLoadEmployees()));
      break;
    case 'sectors':
      tester.runTest('Login Test', () => tester.testLogin())
        .then(() => tester.runTest('Sectors Test', () => tester.testLoadSectors()));
      break;
    case 'load':
      const endpoint = process.argv[3] || '/employees';
      tester.runLoadTest(endpoint);
      break;
    case 'all':
    default:
      tester.runAllTests();
      break;
  }
}

module.exports = CriticalEndpointTester;
