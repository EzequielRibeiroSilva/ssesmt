#!/usr/bin/env node

/**
 * Script para remover logs de desenvolvimento antes do build de produção
 * Remove console.log, console.warn, console.error (exceto os essenciais)
 */

const fs = require('fs');
const path = require('path');

// Diretórios para processar
const directories = [
  'frontend/src',
  'backend/src'
];

// Padrões de logs para remover (exceto logs essenciais de erro)
const logPatterns = [
  /console\.log\([^)]*\);?\s*$/gm,
  /console\.warn\([^)]*\);?\s*$/gm,
  /console\.info\([^)]*\);?\s*$/gm,
  /console\.debug\([^)]*\);?\s*$/gm
];

// Arquivos que devem manter logs (logs essenciais de erro)
const keepLogsFiles = [
  'logger.js',
  'monitoring.service.js',
  'errorHandler.js',
  'auth.service.js'
];

function shouldKeepLogs(filePath) {
  return keepLogsFiles.some(file => filePath.includes(file));
}

function cleanFile(filePath) {
  if (shouldKeepLogs(filePath)) {
    console.log(`⏭️  Mantendo logs essenciais: ${filePath}`);
    return;
  }

  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let originalContent = content;
    
    // Remover logs de desenvolvimento
    logPatterns.forEach(pattern => {
      content = content.replace(pattern, '');
    });
    
    // Remover linhas vazias excessivas
    content = content.replace(/\n\s*\n\s*\n/g, '\n\n');
    
    if (content !== originalContent) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`✅ Logs removidos: ${filePath}`);
    }
  } catch (error) {
    console.error(`❌ Erro ao processar ${filePath}:`, error.message);
  }
}

function processDirectory(dir) {
  if (!fs.existsSync(dir)) {
    console.log(`⚠️  Diretório não encontrado: ${dir}`);
    return;
  }

  const files = fs.readdirSync(dir, { withFileTypes: true });
  
  files.forEach(file => {
    const fullPath = path.join(dir, file.name);
    
    if (file.isDirectory()) {
      processDirectory(fullPath);
    } else if (file.name.endsWith('.js') || file.name.endsWith('.jsx')) {
      cleanFile(fullPath);
    }
  });
}

console.log('🧹 Iniciando limpeza de logs para produção...\n');

directories.forEach(dir => {
  console.log(`📁 Processando: ${dir}`);
  processDirectory(dir);
  console.log('');
});

console.log('✅ Limpeza de logs concluída!');
console.log('\n⚠️  IMPORTANTE: Execute este script apenas antes do build de produção');
console.log('⚠️  Mantenha uma cópia do código com logs para desenvolvimento');
