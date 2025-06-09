const cron = require('node-cron');
const TrainingAlertService = require('../services/trainingAlertService');

class TrainingAlertJob {
  constructor() {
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
   * Inicializar job de alertas de treinamento
   */
  start() {
    console.log('🔔 Iniciando job de alertas de treinamento...');

    // Executar diariamente às 6:00 da manhã (horário de Brasília)
    const cronExpression = '0 6 * * *';
    
    this.job = cron.schedule(cronExpression, async () => {
      await this.executeJob();
    }, {
      scheduled: true,
      timezone: 'America/Sao_Paulo'
    });

    // Calcular próxima execução
    this.updateNextRun();

    console.log(`📅 Job de alertas de treinamento agendado para: ${cronExpression} (horário de Brasília)`);
    console.log(`⏰ Próxima execução: ${this.nextRun?.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`);

    // Executar uma vez na inicialização se não foi executado hoje
    this.checkAndRunInitial();
  }

  /**
   * Executar job de geração de alertas
   */
  async executeJob() {
    if (this.isRunning) {
      console.log('⚠️ Job de alertas de treinamento já está em execução, pulando...');
      return;
    }

    this.isRunning = true;
    this.lastRun = new Date();
    this.stats.totalRuns++;

    try {
      console.log('🔔 Executando job de alertas de treinamento...');
      
      const startTime = Date.now();
      const result = await TrainingAlertService.generateTrainingAlerts();
      const duration = Date.now() - startTime;

      this.stats.successfulRuns++;
      this.stats.lastError = null;

      console.log('✅ Job de alertas de treinamento concluído com sucesso!');
      console.log(`   - Alertas criados: ${result.created}`);
      console.log(`   - Alertas atualizados: ${result.updated}`);
      console.log(`   - Alertas resolvidos: ${result.resolved}`);
      console.log(`   - Duração: ${duration}ms`);

      // Atualizar próxima execução
      this.updateNextRun();

    } catch (error) {
      this.stats.failedRuns++;
      this.stats.lastError = {
        message: error.message,
        stack: error.stack,
        timestamp: new Date()
      };

      console.error('❌ Erro no job de alertas de treinamento:', error);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Verificar se deve executar na inicialização
   */
  async checkAndRunInitial() {
    try {
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      
      // Se não foi executado hoje, executar agora
      if (!this.lastRun || this.lastRun < todayStart) {
        console.log('🔄 Executando job inicial de alertas de treinamento...');
        setTimeout(() => {
          this.executeJob();
        }, 5000); // Aguardar 5 segundos para o sistema inicializar
      } else {
        console.log('✅ Job de alertas de treinamento já foi executado hoje');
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
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(6, 0, 0, 0);
    
    this.nextRun = tomorrow;
  }

  /**
   * Parar job
   */
  stop() {
    if (this.job) {
      this.job.stop();
      console.log('🛑 Job de alertas de treinamento parado');
    }
  }

  /**
   * Executar manualmente
   */
  async runManually() {
    console.log('🔄 Executando job de alertas de treinamento manualmente...');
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
   * Obter estatísticas
   */
  getStats() {
    return {
      ...this.stats,
      successRate: this.stats.totalRuns > 0 
        ? Math.round((this.stats.successfulRuns / this.stats.totalRuns) * 100) 
        : 0,
      uptime: this.lastRun ? Date.now() - this.lastRun.getTime() : 0
    };
  }
}

// Instância singleton
const trainingAlertJob = new TrainingAlertJob();

module.exports = trainingAlertJob;
