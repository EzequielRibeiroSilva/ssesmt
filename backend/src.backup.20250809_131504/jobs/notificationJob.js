const cron = require('node-cron');
const notificationService = require('../services/notificationService');

class NotificationJob {
  constructor() {
    this.job = null;
    this.isRunning = false;
    this.lastRun = null;
    this.nextRun = null;
    this.stats = {
      totalRuns: 0,
      successfulRuns: 0,
      failedRuns: 0,
      lastError: null
    };
  }

  /**
   * Inicializar job de notificações
   */
  start() {
    console.log('🔔 Iniciando job de notificações...');

    // Executar a cada 4 horas
    const cronExpression = '0 */4 * * *';
    
    this.job = cron.schedule(cronExpression, async () => {
      await this.executeJob();
    }, {
      scheduled: true,
      timezone: 'America/Sao_Paulo'
    });

    // Calcular próxima execução
    this.updateNextRun();

    console.log(`📅 Job de notificações agendado para: ${cronExpression} (horário de Brasília)`);
    console.log(`⏰ Próxima execução: ${this.nextRun?.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`);

    // Executar uma vez na inicialização
    this.checkAndRunInitial();
  }

  /**
   * Executar job de notificações
   */
  async executeJob() {
    if (this.isRunning) {
      console.log('⚠️ Job de notificações já está em execução, pulando...');
      return;
    }

    this.isRunning = true;
    this.lastRun = new Date();
    this.stats.totalRuns++;

    try {
      console.log('🔔 Executando job de notificações...');
      
      const startTime = Date.now();
      const result = await notificationService.processAllNotifications();
      const duration = Date.now() - startTime;

      this.stats.successfulRuns++;
      this.stats.lastError = null;

      console.log('✅ Job de notificações concluído com sucesso!');
      console.log(`   - Lembretes enviados:`, result.confirmationReminders);
      console.log(`   - Confirmações expiradas: ${result.expiredNotifications}`);
      console.log(`   - Alertas do sistema: ${result.systemAlerts}`);
      console.log(`   - Duração: ${duration}ms`);

      // Atualizar próxima execução
      this.updateNextRun();

    } catch (error) {
      this.stats.failedRuns++;
      this.stats.lastError = error.message;
      
      console.error('❌ Erro no job de notificações:', error);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Verificar se deve executar na inicialização
   */
  async checkAndRunInitial() {
    try {
      const now = new Date();
      const fourHoursAgo = new Date(now.getTime() - 4 * 60 * 60 * 1000);
      
      // Se não foi executado nas últimas 4 horas, executar agora
      if (!this.lastRun || this.lastRun < fourHoursAgo) {
        console.log('🔄 Executando job inicial de notificações...');
        setTimeout(() => {
          this.executeJob();
        }, 10000); // Aguardar 10 segundos para o sistema inicializar
      } else {
        console.log('✅ Job de notificações foi executado recentemente');
      }
    } catch (error) {
      console.error('❌ Erro ao verificar execução inicial:', error);
    }
  }

  /**
   * Atualizar próxima execução
   */
  updateNextRun() {
    const now = new Date();
    const nextRun = new Date(now);
    
    // Próxima execução em 4 horas
    nextRun.setHours(nextRun.getHours() + 4);
    nextRun.setMinutes(0);
    nextRun.setSeconds(0);
    nextRun.setMilliseconds(0);
    
    this.nextRun = nextRun;
  }

  /**
   * Parar job
   */
  stop() {
    if (this.job) {
      this.job.stop();
      console.log('🛑 Job de notificações parado');
    }
  }

  /**
   * Executar manualmente
   */
  async runManually() {
    console.log('🔄 Executando job de notificações manualmente...');
    await this.executeJob();
  }

  /**
   * Obter status do job
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      isScheduled: this.job ? this.job.scheduled : false,
      lastRun: this.lastRun,
      nextRun: this.nextRun,
      stats: this.stats
    };
  }

  /**
   * Resetar estatísticas
   */
  resetStats() {
    this.stats = {
      totalRuns: 0,
      successfulRuns: 0,
      failedRuns: 0,
      lastError: null
    };
    console.log('📊 Estatísticas do job de notificações resetadas');
  }
}

module.exports = new NotificationJob();
