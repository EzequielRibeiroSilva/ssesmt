const cron = require('node-cron');
const backupService = require('./backup.service');
const recoveryService = require('./recovery.service');
const cloudBackupService = require('./cloudBackup.service');
const backupEmailService = require('./backupEmail.service');
const fs = require('fs');
const path = require('path');

class AutoBackupService {
  constructor() {
    this.isRunning = false;
    this.lastBackup = null;
    this.backupSchedule = '0 2 * * *'; // Todo dia às 2h da manhã
    this.criticalOperations = [
      'employee.create',
      'employee.update', 
      'employee.delete',
      'equipment.create',
      'equipment.update',
      'equipment.delete',
      'delivery.create',
      'delivery.update',
      'delivery.delete',
      'company.delete',
      'user.delete'
    ];
    this.logFile = path.join(__dirname, '../../logs/backup.log');
    this.ensureLogDirectory();
  }

  // Garantir que o diretório de logs existe
  ensureLogDirectory() {
    const logDir = path.dirname(this.logFile);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
  }

  // Iniciar serviço de backup automático
  start() {
    if (this.isRunning) {
      console.log('⚠️ Serviço de backup automático já está rodando');
      return;
    }

    console.log('🚀 Iniciando serviço de backup automático...');
    
    // Backup diário agendado
    this.dailyBackupTask = cron.schedule(this.backupSchedule, async () => {
      await this.performScheduledBackup();
    }, {
      scheduled: false,
      timezone: "America/Sao_Paulo"
    });

    this.dailyBackupTask.start();
    this.isRunning = true;
    
    this.log('Serviço de backup automático iniciado');
    console.log(`📅 Backup diário agendado para: ${this.backupSchedule} (horário de Brasília)`);
    
    // Verificar se há backups recentes
    this.checkRecentBackups();
  }

  // Parar serviço
  stop() {
    if (!this.isRunning) {
      console.log('⚠️ Serviço de backup automático não está rodando');
      return;
    }

    if (this.dailyBackupTask) {
      this.dailyBackupTask.stop();
    }
    
    this.isRunning = false;
    this.log('Serviço de backup automático parado');
    console.log('🛑 Serviço de backup automático parado');
  }

  // Backup agendado
  async performScheduledBackup() {
    try {
      this.log('Iniciando backup diário agendado');
      console.log('⏰ Executando backup diário agendado...');
      
      const result = await backupService.createFullBackup('scheduled-daily');
      
      this.lastBackup = {
        timestamp: new Date().toISOString(),
        type: 'scheduled',
        success: true,
        backupId: result.backupId,
        size: result.totalSize
      };

      this.log(`Backup diário concluído com sucesso: ${result.backupId}`);
      console.log('✅ Backup diário concluído com sucesso');
      
      // Verificar integridade do backup criado
      await this.verifyLastBackup(result.backupId);

      // Executar backup em cloud
      try {
        console.log('☁️ Iniciando backup em cloud...');
        const cloudResult = await cloudBackupService.performFullBackup();

        if (cloudResult.errors.length === 0) {
          this.log('Backup em cloud concluído com sucesso');
          console.log('✅ Backup em cloud concluído com sucesso');
        } else {
          this.log(`Backup em cloud com erros: ${cloudResult.errors.join(', ')}`, 'WARN');
          console.warn('⚠️ Backup em cloud concluído com erros:', cloudResult.errors);
        }
      } catch (cloudError) {
        this.log(`Erro no backup em cloud: ${cloudError.message}`, 'ERROR');
        console.error('❌ Erro no backup em cloud:', cloudError);
        // Não falhar o backup local por causa do cloud
      }

      // Enviar backup por email
      try {
        console.log('📧 Enviando backup por email...');
        const emailSent = await backupEmailService.sendBackupEmail({
          backupId: result.backupId,
          filename: result.filename,
          filePath: result.filePath,
          size: result.size,
          createdAt: new Date()
        });

        if (emailSent) {
          this.log('Backup enviado por email com sucesso');
          console.log('✅ Backup enviado por email com sucesso');
        } else {
          this.log('Falha ao enviar backup por email', 'WARN');
          console.warn('⚠️ Falha ao enviar backup por email');
        }
      } catch (emailError) {
        this.log(`Erro ao enviar backup por email: ${emailError.message}`, 'ERROR');
        console.error('❌ Erro ao enviar backup por email:', emailError);
        // Não falhar o backup por causa do email
      }

    } catch (error) {
      this.lastBackup = {
        timestamp: new Date().toISOString(),
        type: 'scheduled',
        success: false,
        error: error.message
      };

      this.log(`Erro no backup diário: ${error.message}`, 'ERROR');
      console.error('❌ Erro no backup diário:', error);
      
      // Tentar novamente em 1 hora
      setTimeout(() => {
        this.performScheduledBackup();
      }, 60 * 60 * 1000);
    }
  }

  // Backup antes de operações críticas
  async performCriticalOperationBackup(operation, context = {}) {
    try {
      if (!this.criticalOperations.includes(operation)) {
        return null; // Operação não crítica
      }

      this.log(`Backup pré-operação crítica: ${operation}`);
      console.log(`🔒 Criando backup antes da operação crítica: ${operation}`);
      
      const result = await backupService.createFullBackup(`pre-${operation}`);
      
      this.log(`Backup pré-operação concluído: ${result.backupId}`);
      
      return result;
    } catch (error) {
      this.log(`Erro no backup pré-operação ${operation}: ${error.message}`, 'ERROR');
      console.error(`❌ Erro no backup pré-operação ${operation}:`, error);
      throw error;
    }
  }

  // Verificar backups recentes (sem criar automaticamente)
  async checkRecentBackups() {
    try {
      const backupResult = await recoveryService.listAvailableBackups();
      const backups = backupResult.backups || [];

      if (backups.length === 0) {
        console.log('⚠️ Nenhum backup encontrado - backup será criado no próximo agendamento');
        return;
      }

      const latestBackup = backups[0];
      const backupAge = Date.now() - new Date(latestBackup.timestamp).getTime();
      const hoursOld = backupAge / (1000 * 60 * 60);

      if (hoursOld > 48) {
        console.log(`⚠️ Último backup tem ${Math.round(hoursOld)} horas - backup será atualizado no próximo agendamento`);
      } else {
        console.log(`✅ Backup recente encontrado (${Math.round(hoursOld)} horas atrás)`);
      }

      this.lastBackup = {
        timestamp: latestBackup.timestamp,
        type: 'existing',
        success: true,
        backupId: latestBackup.backupId,
        age: hoursOld
      };

    } catch (error) {
      console.error('❌ Erro ao verificar backups recentes:', error);
      this.log(`Erro ao verificar backups recentes: ${error.message}`, 'ERROR');
    }
  }

  // Verificar integridade do último backup
  async verifyLastBackup(backupId) {
    try {
      console.log(`🔍 Verificando integridade do backup: ${backupId}`);
      
      const verification = await recoveryService.verifyBackupIntegrity(backupId);
      
      if (verification.isValid) {
        this.log(`Backup ${backupId} verificado - íntegro`);
        console.log('✅ Backup verificado - íntegro');
      } else {
        this.log(`Backup ${backupId} corrompido: ${verification.issues.join(', ')}`, 'ERROR');
        console.error('❌ Backup corrompido:', verification.issues);
        
        // Tentar criar novo backup
        console.log('🔄 Tentando criar novo backup devido à corrupção...');
        await backupService.createFullBackup('corruption-recovery');
      }
      
      return verification;
    } catch (error) {
      this.log(`Erro ao verificar backup ${backupId}: ${error.message}`, 'ERROR');
      console.error('❌ Erro ao verificar backup:', error);
    }
  }

  // Monitoramento de saúde do sistema de backup
  async getBackupHealth() {
    try {
      const backups = await recoveryService.listAvailableBackups();
      const totalBackups = backups.length;
      
      let healthScore = 100;
      const issues = [];

      // Verificar se há backups
      if (totalBackups === 0) {
        healthScore -= 50;
        issues.push('Nenhum backup encontrado');
      }

      // Verificar backup recente
      if (totalBackups > 0) {
        const latestBackup = backups[0];
        const backupAge = Date.now() - new Date(latestBackup.timestamp).getTime();
        const hoursOld = backupAge / (1000 * 60 * 60);

        if (hoursOld > 48) {
          healthScore -= 30;
          issues.push(`Último backup muito antigo (${Math.round(hoursOld)} horas)`);
        } else if (hoursOld > 24) {
          healthScore -= 15;
          issues.push(`Último backup com mais de 24 horas`);
        }
      }

      // Verificar integridade dos últimos 3 backups
      const recentBackups = backups.slice(0, 3);
      let corruptedBackups = 0;
      
      for (const backup of recentBackups) {
        try {
          const verification = await recoveryService.verifyBackupIntegrity(backup.backupId);
          if (!verification.isValid) {
            corruptedBackups++;
          }
        } catch (error) {
          corruptedBackups++;
        }
      }

      if (corruptedBackups > 0) {
        healthScore -= (corruptedBackups * 20);
        issues.push(`${corruptedBackups} backup(s) corrompido(s) nos últimos 3`);
      }

      // Verificar se o serviço está rodando
      if (!this.isRunning) {
        healthScore -= 25;
        issues.push('Serviço de backup automático não está rodando');
      }

      const status = healthScore >= 80 ? 'healthy' : healthScore >= 60 ? 'warning' : 'critical';

      return {
        status,
        healthScore,
        issues,
        totalBackups,
        lastBackup: this.lastBackup,
        isServiceRunning: this.isRunning,
        recentBackups: backups.slice(0, 5).map(b => ({
          backupId: b.backupId,
          timestamp: b.timestamp,
          size: b.size,
          reason: b.reason
        }))
      };
    } catch (error) {
      return {
        status: 'error',
        healthScore: 0,
        issues: [`Erro ao verificar saúde: ${error.message}`],
        error: error.message
      };
    }
  }

  // Configurar agendamento personalizado
  setSchedule(cronExpression) {
    if (this.dailyBackupTask) {
      this.dailyBackupTask.stop();
    }

    this.backupSchedule = cronExpression;
    
    this.dailyBackupTask = cron.schedule(this.backupSchedule, async () => {
      await this.performScheduledBackup();
    }, {
      scheduled: true,
      timezone: "America/Sao_Paulo"
    });

    this.log(`Agendamento alterado para: ${cronExpression}`);
    console.log(`📅 Agendamento de backup alterado para: ${cronExpression}`);
  }

  // Log de eventos
  log(message, level = 'INFO') {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] [${level}] ${message}\n`;
    
    try {
      fs.appendFileSync(this.logFile, logEntry);
    } catch (error) {
      console.error('Erro ao escrever log:', error);
    }
  }

  // Obter logs recentes
  getRecentLogs(lines = 100) {
    try {
      if (!fs.existsSync(this.logFile)) {
        return [];
      }

      const content = fs.readFileSync(this.logFile, 'utf8');
      const allLines = content.split('\n').filter(line => line.trim());
      
      return allLines.slice(-lines);
    } catch (error) {
      console.error('Erro ao ler logs:', error);
      return [];
    }
  }

  getNextScheduledRun() {
    try {
      if (!this.dailyBackupTask) return null;

      // Calcular próxima execução baseada no cron schedule
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(2, 0, 0, 0); // 02:00

      return tomorrow.toISOString();
    } catch (error) {
      console.error('Erro ao calcular próxima execução:', error);
      return null;
    }
  }

  // Status do serviço
  getStatus() {
    return {
      isRunning: this.isRunning,
      schedule: this.backupSchedule,
      lastBackup: this.lastBackup,
      criticalOperations: this.criticalOperations,
      nextScheduledRun: this.dailyBackupTask ? this.getNextScheduledRun() : null
    };
  }
}

module.exports = new AutoBackupService();
