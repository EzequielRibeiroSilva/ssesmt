#!/usr/bin/env node

const backupService = require('../src/services/backup.service');
const recoveryService = require('../src/services/recovery.service');
const autoBackupService = require('../src/services/autoBackup.service');

// Cores para output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function colorize(text, color) {
  return `${colors[color]}${text}${colors.reset}`;
}

function showHelp() {
  console.log(colorize('\n🔒 SSESMT - Gerenciador de Backup e Recuperação', 'bright'));
  console.log(colorize('='.repeat(50), 'cyan'));
  console.log('\nComandos disponíveis:');
  console.log(colorize('  create', 'green') + '           - Criar backup completo');
  console.log(colorize('  list', 'green') + '             - Listar backups disponíveis');
  console.log(colorize('  verify <id>', 'green') + '      - Verificar integridade de um backup');
  console.log(colorize('  recover <id>', 'green') + '     - Recuperar sistema de um backup');
  console.log(colorize('  health', 'green') + '           - Verificar saúde do sistema de backup');
  console.log(colorize('  service start', 'green') + '    - Iniciar serviço automático');
  console.log(colorize('  service stop', 'green') + '     - Parar serviço automático');
  console.log(colorize('  service status', 'green') + '   - Status do serviço automático');
  console.log(colorize('  logs', 'green') + '             - Mostrar logs recentes');
  console.log(colorize('  help', 'green') + '             - Mostrar esta ajuda');
  console.log('\nExemplos:');
  console.log(colorize('  node scripts/backup-manager.js create', 'yellow'));
  console.log(colorize('  node scripts/backup-manager.js verify backup-2024-01-15T10-30-00', 'yellow'));
  console.log(colorize('  node scripts/backup-manager.js recover backup-2024-01-15T10-30-00', 'yellow'));
  console.log('');
}

async function createBackup() {
  try {
    console.log(colorize('🔄 Criando backup completo...', 'blue'));
    const result = await backupService.createFullBackup('manual-script');
    
    console.log(colorize('✅ Backup criado com sucesso!', 'green'));
    console.log(`📋 ID do Backup: ${colorize(result.backupId, 'cyan')}`);
    console.log(`📊 Tamanho Total: ${colorize((result.totalSize / 1024 / 1024).toFixed(2) + ' MB', 'yellow')}`);
    console.log(`📁 Localização: ${result.manifestFile}`);
  } catch (error) {
    console.error(colorize('❌ Erro ao criar backup:', 'red'), error.message);
    process.exit(1);
  }
}

async function listBackups() {
  try {
    console.log(colorize('📋 Listando backups disponíveis...', 'blue'));
    const backups = await recoveryService.listAvailableBackups();
    
    if (backups.length === 0) {
      console.log(colorize('⚠️ Nenhum backup encontrado', 'yellow'));
      return;
    }

    console.log(colorize('\n📦 Backups Disponíveis:', 'bright'));
    console.log(colorize('='.repeat(80), 'cyan'));
    
    backups.forEach((backup, index) => {
      const age = Math.round((Date.now() - new Date(backup.timestamp).getTime()) / (1000 * 60 * 60));
      console.log(`${colorize((index + 1).toString().padStart(2), 'magenta')}. ${colorize(backup.backupId, 'cyan')}`);
      console.log(`    📅 Data: ${new Date(backup.timestamp).toLocaleString('pt-BR')}`);
      console.log(`    ⏰ Idade: ${colorize(age + ' horas', 'yellow')}`);
      console.log(`    📊 Tamanho: ${colorize(backup.size, 'green')}`);
      console.log(`    🎯 Motivo: ${backup.reason || 'N/A'}`);
      console.log('');
    });
  } catch (error) {
    console.error(colorize('❌ Erro ao listar backups:', 'red'), error.message);
    process.exit(1);
  }
}

async function verifyBackup(backupId) {
  try {
    console.log(colorize(`🔍 Verificando integridade do backup: ${backupId}`, 'blue'));
    const verification = await recoveryService.verifyBackupIntegrity(backupId);
    
    if (verification.isValid) {
      console.log(colorize('✅ Backup íntegro - todos os arquivos estão corretos', 'green'));
    } else {
      console.log(colorize('❌ Problemas encontrados no backup:', 'red'));
      verification.issues.forEach(issue => {
        console.log(colorize(`   • ${issue}`, 'red'));
      });
    }
  } catch (error) {
    console.error(colorize('❌ Erro ao verificar backup:', 'red'), error.message);
    process.exit(1);
  }
}

async function recoverBackup(backupId) {
  try {
    console.log(colorize(`⚠️ ATENÇÃO: Você está prestes a recuperar o sistema do backup: ${backupId}`, 'red'));
    console.log(colorize('Esta operação irá:', 'yellow'));
    console.log('  • Criar um backup de segurança dos dados atuais');
    console.log('  • Substituir todos os dados do banco de dados');
    console.log('  • Restaurar todos os arquivos');
    console.log('');
    
    // Simular confirmação (em produção, usar readline)
    console.log(colorize('🔄 Iniciando recuperação...', 'blue'));
    
    const result = await recoveryService.performFullRecovery(backupId);
    
    console.log(colorize('✅ Recuperação concluída com sucesso!', 'green'));
    console.log(`📋 Backup Recuperado: ${colorize(result.backupId, 'cyan')}`);
    console.log(`⏰ Recuperado em: ${new Date(result.recoveredAt).toLocaleString('pt-BR')}`);
  } catch (error) {
    console.error(colorize('❌ Erro na recuperação:', 'red'), error.message);
    process.exit(1);
  }
}

async function checkHealth() {
  try {
    console.log(colorize('🏥 Verificando saúde do sistema de backup...', 'blue'));
    const health = await autoBackupService.getBackupHealth();
    
    const statusColors = {
      healthy: 'green',
      warning: 'yellow',
      critical: 'red',
      error: 'red'
    };
    
    console.log(colorize('\n📊 Relatório de Saúde:', 'bright'));
    console.log(colorize('='.repeat(40), 'cyan'));
    console.log(`Status: ${colorize(health.status.toUpperCase(), statusColors[health.status])}`);
    console.log(`Pontuação: ${colorize(health.healthScore + '/100', health.healthScore >= 80 ? 'green' : health.healthScore >= 60 ? 'yellow' : 'red')}`);
    console.log(`Total de Backups: ${colorize(health.totalBackups, 'cyan')}`);
    console.log(`Serviço Rodando: ${colorize(health.isServiceRunning ? 'SIM' : 'NÃO', health.isServiceRunning ? 'green' : 'red')}`);
    
    if (health.lastBackup) {
      const age = Math.round((Date.now() - new Date(health.lastBackup.timestamp).getTime()) / (1000 * 60 * 60));
      console.log(`Último Backup: ${colorize(age + ' horas atrás', age <= 24 ? 'green' : age <= 48 ? 'yellow' : 'red')}`);
    }
    
    if (health.issues.length > 0) {
      console.log(colorize('\n⚠️ Problemas Encontrados:', 'yellow'));
      health.issues.forEach(issue => {
        console.log(colorize(`   • ${issue}`, 'red'));
      });
    }
    
    if (health.recentBackups.length > 0) {
      console.log(colorize('\n📦 Backups Recentes:', 'bright'));
      health.recentBackups.forEach(backup => {
        const age = Math.round((Date.now() - new Date(backup.timestamp).getTime()) / (1000 * 60 * 60));
        console.log(`   • ${backup.backupId} (${age}h atrás) - ${backup.size}`);
      });
    }
  } catch (error) {
    console.error(colorize('❌ Erro ao verificar saúde:', 'red'), error.message);
    process.exit(1);
  }
}

async function serviceCommand(action) {
  try {
    switch (action) {
      case 'start':
        console.log(colorize('🚀 Iniciando serviço de backup automático...', 'blue'));
        autoBackupService.start();
        console.log(colorize('✅ Serviço iniciado com sucesso', 'green'));
        break;
        
      case 'stop':
        console.log(colorize('🛑 Parando serviço de backup automático...', 'blue'));
        autoBackupService.stop();
        console.log(colorize('✅ Serviço parado com sucesso', 'green'));
        break;
        
      case 'status':
        const status = autoBackupService.getStatus();
        console.log(colorize('\n📊 Status do Serviço:', 'bright'));
        console.log(colorize('='.repeat(30), 'cyan'));
        console.log(`Rodando: ${colorize(status.isRunning ? 'SIM' : 'NÃO', status.isRunning ? 'green' : 'red')}`);
        console.log(`Agendamento: ${colorize(status.schedule, 'cyan')}`);
        if (status.lastBackup) {
          console.log(`Último Backup: ${new Date(status.lastBackup.timestamp).toLocaleString('pt-BR')}`);
          console.log(`Status: ${colorize(status.lastBackup.success ? 'SUCESSO' : 'ERRO', status.lastBackup.success ? 'green' : 'red')}`);
        }
        break;
        
      default:
        console.log(colorize('❌ Ação inválida. Use: start, stop ou status', 'red'));
        process.exit(1);
    }
  } catch (error) {
    console.error(colorize('❌ Erro no comando de serviço:', 'red'), error.message);
    process.exit(1);
  }
}

async function showLogs() {
  try {
    console.log(colorize('📄 Logs recentes do sistema de backup:', 'blue'));
    const logs = autoBackupService.getRecentLogs(50);
    
    if (logs.length === 0) {
      console.log(colorize('⚠️ Nenhum log encontrado', 'yellow'));
      return;
    }
    
    console.log(colorize('\n📋 Últimos 50 logs:', 'bright'));
    console.log(colorize('='.repeat(80), 'cyan'));
    
    logs.forEach(log => {
      const level = log.includes('[ERROR]') ? 'red' : log.includes('[WARN]') ? 'yellow' : 'green';
      console.log(colorize(log, level));
    });
  } catch (error) {
    console.error(colorize('❌ Erro ao obter logs:', 'red'), error.message);
    process.exit(1);
  }
}

// Main function
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args[0] === 'help') {
    showHelp();
    return;
  }
  
  const command = args[0];
  const subCommand = args[1];
  
  try {
    switch (command) {
      case 'create':
        await createBackup();
        break;
        
      case 'list':
        await listBackups();
        break;
        
      case 'verify':
        if (!subCommand) {
          console.log(colorize('❌ ID do backup é obrigatório', 'red'));
          process.exit(1);
        }
        await verifyBackup(subCommand);
        break;
        
      case 'recover':
        if (!subCommand) {
          console.log(colorize('❌ ID do backup é obrigatório', 'red'));
          process.exit(1);
        }
        await recoverBackup(subCommand);
        break;
        
      case 'health':
        await checkHealth();
        break;
        
      case 'service':
        if (!subCommand) {
          console.log(colorize('❌ Ação do serviço é obrigatória (start/stop/status)', 'red'));
          process.exit(1);
        }
        await serviceCommand(subCommand);
        break;
        
      case 'logs':
        await showLogs();
        break;
        
      default:
        console.log(colorize(`❌ Comando desconhecido: ${command}`, 'red'));
        showHelp();
        process.exit(1);
    }
  } catch (error) {
    console.error(colorize('❌ Erro fatal:', 'red'), error.message);
    process.exit(1);
  }
}

// Execute if run directly
if (require.main === module) {
  main().then(() => {
    process.exit(0);
  }).catch(error => {
    console.error(colorize('❌ Erro fatal:', 'red'), error);
    process.exit(1);
  });
}

module.exports = { main };
