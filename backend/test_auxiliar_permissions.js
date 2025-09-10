#!/usr/bin/env node

/**
 * Script de teste para verificar as correções de permissões para usuários auxiliares
 * Este script testa se os usuários auxiliares conseguem acessar os dados dos colaboradores
 */

const axios = require('axios');

// Configurações
const API_BASE_URL = 'http://localhost:5002/api';
const TEST_CONFIG = {
  // Credenciais de teste - substitua pelos dados reais do seu ambiente
  auxiliarUser: {
    email: 'testandoquintoauxiliar@gmail.com',
    password: '123456'
  },
  commonUser: {
    email: 'comum@teste.com',
    password: 'senha123'
  }
};

class AuxiliarPermissionTester {
  constructor() {
    this.auxiliarToken = null;
    this.commonToken = null;
    this.testResults = [];
  }

  async runTests() {
    console.log('🔍 INICIANDO AUDITORIA DE PERMISSÕES PARA USUÁRIOS AUXILIARES');
    console.log('=' * 70);

    try {
      // 1. Fazer login como usuário auxiliar
      await this.loginAsAuxiliar();
      
      // 2. Fazer login como usuário comum (para comparação)
      await this.loginAsCommon();
      
      // 3. Testar acesso aos colaboradores
      await this.testEmployeeAccess();
      
      // 4. Testar acesso ao histórico de colaboradores
      await this.testEmployeeHistory();
      
      // 5. Testar acesso aos dados de EPI
      await this.testEPIAccess();
      
      // 6. Gerar relatório
      this.generateReport();
      
    } catch (error) {
      console.error('❌ Erro durante os testes:', error.message);
    }
  }

  async loginAsAuxiliar() {
    try {
      console.log('\n📋 Fazendo login como usuário auxiliar...');
      const response = await axios.post(`${API_BASE_URL}/auth/login`, TEST_CONFIG.auxiliarUser);
      
      if (response.data.success) {
        this.auxiliarToken = response.data.accessToken;
        console.log('✅ Login auxiliar realizado com sucesso');
        this.addTestResult('Login Auxiliar', 'SUCESSO', 'Usuário auxiliar conseguiu fazer login');
      } else {
        throw new Error('Falha no login do auxiliar');
      }
    } catch (error) {
      console.log('❌ Falha no login do auxiliar:', error.response?.data?.message || error.message);
      this.addTestResult('Login Auxiliar', 'FALHA', error.response?.data?.message || error.message);
    }
  }

  async loginAsCommon() {
    try {
      console.log('\n📋 Fazendo login como usuário comum...');
      const response = await axios.post(`${API_BASE_URL}/auth/login`, TEST_CONFIG.commonUser);
      
      if (response.data.success) {
        this.commonToken = response.data.accessToken;
        console.log('✅ Login comum realizado com sucesso');
        this.addTestResult('Login Comum', 'SUCESSO', 'Usuário comum conseguiu fazer login');
      } else {
        throw new Error('Falha no login do usuário comum');
      }
    } catch (error) {
      console.log('❌ Falha no login do usuário comum:', error.response?.data?.message || error.message);
      this.addTestResult('Login Comum', 'FALHA', error.response?.data?.message || error.message);
    }
  }

  async testEmployeeAccess() {
    console.log('\n👥 TESTANDO ACESSO AOS COLABORADORES');
    console.log('-' * 50);

    if (!this.auxiliarToken) {
      console.log('⚠️ Token auxiliar não disponível, pulando teste');
      return;
    }

    try {
      // Testar listagem de colaboradores
      console.log('📋 Testando listagem de colaboradores...');
      const response = await axios.get(`${API_BASE_URL}/employees`, {
        headers: { Authorization: `Bearer ${this.auxiliarToken}` }
      });

      if (response.data.success) {
        console.log(`✅ Auxiliar conseguiu listar ${response.data.data.length} colaboradores`);
        this.addTestResult('Listagem Colaboradores', 'SUCESSO', `${response.data.data.length} colaboradores encontrados`);
        
        // Se há colaboradores, testar acesso individual
        if (response.data.data.length > 0) {
          await this.testIndividualEmployeeAccess(response.data.data[0].id);
        }
      } else {
        throw new Error('Resposta sem sucesso');
      }
    } catch (error) {
      console.log('❌ Falha no acesso aos colaboradores:', error.response?.data?.message || error.message);
      this.addTestResult('Listagem Colaboradores', 'FALHA', error.response?.data?.message || error.message);
    }
  }

  async testIndividualEmployeeAccess(employeeId) {
    try {
      console.log(`📋 Testando acesso individual ao colaborador ${employeeId}...`);
      const response = await axios.get(`${API_BASE_URL}/employees/${employeeId}`, {
        headers: { Authorization: `Bearer ${this.auxiliarToken}` }
      });

      if (response.data.success) {
        console.log(`✅ Auxiliar conseguiu acessar dados do colaborador: ${response.data.data.name}`);
        this.addTestResult('Acesso Individual Colaborador', 'SUCESSO', `Dados do colaborador ${response.data.data.name} acessados`);
      } else {
        throw new Error('Resposta sem sucesso');
      }
    } catch (error) {
      console.log('❌ Falha no acesso individual ao colaborador:', error.response?.data?.message || error.message);
      this.addTestResult('Acesso Individual Colaborador', 'FALHA', error.response?.data?.message || error.message);
    }
  }

  async testEmployeeHistory(employeeId) {
    if (!employeeId) return;
    
    try {
      console.log(`📋 Testando acesso ao histórico do colaborador ${employeeId}...`);
      const response = await axios.get(`${API_BASE_URL}/employees/${employeeId}/history`, {
        headers: { Authorization: `Bearer ${this.auxiliarToken}` }
      });

      if (response.data.success) {
        console.log(`✅ Auxiliar conseguiu acessar histórico: ${response.data.count} registros`);
        this.addTestResult('Histórico Colaborador', 'SUCESSO', `${response.data.count} registros de histórico`);
      } else {
        throw new Error('Resposta sem sucesso');
      }
    } catch (error) {
      console.log('❌ Falha no acesso ao histórico:', error.response?.data?.message || error.message);
      this.addTestResult('Histórico Colaborador', 'FALHA', error.response?.data?.message || error.message);
    }
  }

  async testEPIAccess() {
    console.log('\n🦺 TESTANDO ACESSO AOS DADOS DE EPI');
    console.log('-' * 50);

    if (!this.auxiliarToken) {
      console.log('⚠️ Token auxiliar não disponível, pulando teste');
      return;
    }

    // Primeiro, obter um colaborador para testar
    try {
      const employeesResponse = await axios.get(`${API_BASE_URL}/employees`, {
        headers: { Authorization: `Bearer ${this.auxiliarToken}` }
      });

      if (employeesResponse.data.success && employeesResponse.data.data.length > 0) {
        const employeeId = employeesResponse.data.data[0].id;
        
        // Testar acesso ao histórico de EPIs
        await this.testEPIHistory(employeeId);
        
        // Testar acesso aos dados da ficha
        await this.testEPIFormData(employeeId);
      }
    } catch (error) {
      console.log('❌ Não foi possível obter colaboradores para teste de EPI');
    }
  }

  async testEPIHistory(employeeId) {
    try {
      console.log(`📋 Testando acesso ao histórico de EPIs do colaborador ${employeeId}...`);
      const response = await axios.get(`${API_BASE_URL}/epis/delivery/employee/${employeeId}`, {
        headers: { Authorization: `Bearer ${this.auxiliarToken}` }
      });

      if (response.data.success) {
        console.log(`✅ Auxiliar conseguiu acessar histórico de EPIs: ${response.data.count} registros`);
        this.addTestResult('Histórico EPIs', 'SUCESSO', `${response.data.count} registros de EPI`);
      } else {
        throw new Error('Resposta sem sucesso');
      }
    } catch (error) {
      console.log('❌ Falha no acesso ao histórico de EPIs:', error.response?.data?.message || error.message);
      this.addTestResult('Histórico EPIs', 'FALHA', error.response?.data?.message || error.message);
    }
  }

  async testEPIFormData(employeeId) {
    try {
      console.log(`📋 Testando acesso aos dados da ficha de EPI do colaborador ${employeeId}...`);
      const response = await axios.get(`${API_BASE_URL}/epis/delivery/employee/${employeeId}/form-data`, {
        headers: { Authorization: `Bearer ${this.auxiliarToken}` }
      });

      if (response.data.success) {
        console.log(`✅ Auxiliar conseguiu acessar dados da ficha de EPI`);
        this.addTestResult('Dados Ficha EPI', 'SUCESSO', 'Dados da ficha acessados com sucesso');
      } else {
        throw new Error('Resposta sem sucesso');
      }
    } catch (error) {
      console.log('❌ Falha no acesso aos dados da ficha:', error.response?.data?.message || error.message);
      this.addTestResult('Dados Ficha EPI', 'FALHA', error.response?.data?.message || error.message);
    }
  }

  addTestResult(test, status, message) {
    this.testResults.push({
      test,
      status,
      message,
      timestamp: new Date().toISOString()
    });
  }

  generateReport() {
    console.log('\n📊 RELATÓRIO FINAL DA AUDITORIA');
    console.log('=' * 70);
    
    const successCount = this.testResults.filter(r => r.status === 'SUCESSO').length;
    const failureCount = this.testResults.filter(r => r.status === 'FALHA').length;
    
    console.log(`✅ Testes bem-sucedidos: ${successCount}`);
    console.log(`❌ Testes com falha: ${failureCount}`);
    console.log(`📊 Total de testes: ${this.testResults.length}`);
    
    console.log('\n📋 DETALHES DOS TESTES:');
    this.testResults.forEach((result, index) => {
      const icon = result.status === 'SUCESSO' ? '✅' : '❌';
      console.log(`${index + 1}. ${icon} ${result.test}: ${result.message}`);
    });
    
    if (failureCount === 0) {
      console.log('\n🎉 AUDITORIA CONCLUÍDA COM SUCESSO!');
      console.log('Todos os testes passaram. Usuários auxiliares têm acesso adequado aos dados.');
    } else {
      console.log('\n⚠️ AUDITORIA IDENTIFICOU PROBLEMAS');
      console.log('Alguns testes falharam. Verifique as correções implementadas.');
    }
  }
}

// Executar os testes
if (require.main === module) {
  const tester = new AuxiliarPermissionTester();
  tester.runTests().catch(console.error);
}

module.exports = AuxiliarPermissionTester;
