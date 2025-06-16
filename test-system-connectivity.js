#!/usr/bin/env node

/**
 * Script de teste de conectividade do sistema SSESMT
 * Testa a comunicação entre frontend e backend após as correções
 */

import axios from 'axios';

const BACKEND_URL = 'http://localhost:5001/api';
const FRONTEND_URL = 'http://localhost:5173';

// Cores para output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testBackendHealth() {
  log('\n🔍 Testando saúde do backend...', 'blue');
  
  try {
    // Teste básico de conectividade
    const response = await axios.get(`${BACKEND_URL}/auth/test`, {
      timeout: 5000,
      validateStatus: () => true // Aceita qualquer status
    });
    
    if (response.status === 404) {
      log('✅ Backend está respondendo (404 é esperado para rota de teste)', 'green');
      return true;
    } else if (response.status < 500) {
      log('✅ Backend está respondendo', 'green');
      return true;
    } else {
      log(`❌ Backend retornou erro: ${response.status}`, 'red');
      return false;
    }
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      log('❌ Backend não está respondendo (ECONNREFUSED)', 'red');
    } else if (error.code === 'ETIMEDOUT') {
      log('❌ Timeout ao conectar com backend', 'red');
    } else {
      log(`❌ Erro ao conectar com backend: ${error.message}`, 'red');
    }
    return false;
  }
}

async function testFrontendHealth() {
  log('\n🔍 Testando saúde do frontend...', 'blue');
  
  try {
    const response = await axios.get(FRONTEND_URL, {
      timeout: 5000
    });
    
    if (response.status === 200 && response.data.includes('<!doctype html>')) {
      log('✅ Frontend está respondendo corretamente', 'green');
      return true;
    } else {
      log(`❌ Frontend retornou resposta inesperada: ${response.status}`, 'red');
      return false;
    }
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      log('❌ Frontend não está respondindo (ECONNREFUSED)', 'red');
    } else {
      log(`❌ Erro ao conectar com frontend: ${error.message}`, 'red');
    }
    return false;
  }
}

async function testCORSConfiguration() {
  log('\n🔍 Testando configuração CORS...', 'blue');
  
  try {
    // Simular uma requisição CORS do frontend para o backend
    const response = await axios.options(`${BACKEND_URL}/auth/login`, {
      headers: {
        'Origin': 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type'
      },
      timeout: 5000,
      validateStatus: () => true
    });
    
    const corsHeaders = response.headers['access-control-allow-origin'];
    
    if (corsHeaders && (corsHeaders === '*' || corsHeaders.includes('localhost:5173'))) {
      log('✅ CORS configurado corretamente para porta 5173', 'green');
      return true;
    } else {
      log(`❌ CORS não configurado para porta 5173. Headers: ${corsHeaders}`, 'red');
      return false;
    }
  } catch (error) {
    log(`❌ Erro ao testar CORS: ${error.message}`, 'red');
    return false;
  }
}

async function testAPIEndpoints() {
  log('\n🔍 Testando endpoints críticos...', 'blue');
  
  const endpoints = [
    '/auth/login',
    '/units',
    '/alerts/pending',
    '/employees'
  ];
  
  let successCount = 0;
  
  for (const endpoint of endpoints) {
    try {
      const response = await axios.get(`${BACKEND_URL}${endpoint}`, {
        timeout: 5000,
        validateStatus: () => true
      });
      
      // 401 é esperado para endpoints protegidos sem token
      if (response.status === 401 || response.status === 404 || response.status === 200) {
        log(`✅ ${endpoint} - Respondendo (${response.status})`, 'green');
        successCount++;
      } else {
        log(`⚠️  ${endpoint} - Status inesperado: ${response.status}`, 'yellow');
      }
    } catch (error) {
      log(`❌ ${endpoint} - Erro: ${error.message}`, 'red');
    }
  }
  
  return successCount === endpoints.length;
}

async function runTests() {
  log('🚀 INICIANDO TESTES DE CONECTIVIDADE DO SISTEMA SSESMT', 'blue');
  log('=' .repeat(60), 'blue');
  
  const results = {
    backend: await testBackendHealth(),
    frontend: await testFrontendHealth(),
    cors: await testCORSConfiguration(),
    endpoints: await testAPIEndpoints()
  };
  
  log('\n📊 RESUMO DOS TESTES:', 'blue');
  log('=' .repeat(30), 'blue');
  
  Object.entries(results).forEach(([test, passed]) => {
    const status = passed ? '✅ PASSOU' : '❌ FALHOU';
    const color = passed ? 'green' : 'red';
    log(`${test.toUpperCase()}: ${status}`, color);
  });
  
  const allPassed = Object.values(results).every(result => result);
  
  if (allPassed) {
    log('\n🎉 TODOS OS TESTES PASSARAM! Sistema está funcionando corretamente.', 'green');
    log('✅ As correções de porta foram aplicadas com sucesso.', 'green');
    log('✅ Frontend (5173) e Backend (5001) estão se comunicando.', 'green');
  } else {
    log('\n⚠️  ALGUNS TESTES FALHARAM. Verifique os problemas acima.', 'yellow');
  }
  
  return allPassed;
}

// Executar testes se chamado diretamente
runTests().then(success => {
  process.exit(success ? 0 : 1);
}).catch(error => {
  log(`💥 Erro fatal: ${error.message}`, 'red');
  process.exit(1);
});
