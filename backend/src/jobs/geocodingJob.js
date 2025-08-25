const cron = require('node-cron');
const geocodingService = require('../services/geocoding.service');

class GeocodingJob {
  constructor() {
    this.isRunning = false;
    this.lastRun = null;
    this.nextRun = null;
    this.job = null;
    this.processedCount = 0;
    this.errorCount = 0;
  }

  /**
   * Inicializar job de geocodificação
   */
  start() {
    console.log('🗺️ Iniciando job de geocodificação...');

    // Executar a cada 30 minutos
    const cronExpression = '*/30 * * * *';
    
    this.job = cron.schedule(cronExpression, async () => {
      await this.executeJob();
    }, {
      scheduled: true,
      timezone: 'America/Sao_Paulo'
    });

    // Calcular próxima execução
    this.updateNextRun();

    console.log(`📅 Job de geocodificação agendado para: ${cronExpression} (horário de Brasília)`);
    console.log(`⏰ Próxima execução: ${this.nextRun?.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`);

    // Executar uma vez na inicialização
    this.checkAndRunInitial();
  }

  /**
   * Parar o job
   */
  stop() {
    if (this.job) {
      this.job.stop();
      console.log('🛑 Job de geocodificação parado');
    }
  }

  /**
   * Executar o job
   */
  async executeJob() {
    if (this.isRunning) {
      console.log('⚠️ Job de geocodificação já está em execução, pulando...');
      return;
    }

    this.isRunning = true;
    const startTime = new Date();

    try {
      console.log('🚀 Iniciando processamento de geocodificação...');
      
      // Processar até 10 confirmações por vez
      const result = await geocodingService.processPendingGeocodings(10);
      
      this.lastRun = new Date();
      this.processedCount += result.processed;
      this.errorCount += result.failed;
      this.updateNextRun();
      
      const duration = (new Date() - startTime) / 1000;
      
      if (result.processed > 0) {
        console.log(`✅ Geocodificação concluída!`);
        console.log(`📊 Processadas: ${result.processed}`);
        console.log(`✅ Sucessos: ${result.success}`);
        console.log(`❌ Falhas: ${result.failed}`);
        console.log(`⏱️  Tempo de execução: ${duration.toFixed(2)}s`);
        console.log(`📈 Total processado: ${this.processedCount}`);
        console.log(`⏰ Próxima execução: ${this.nextRun}`);
      } else {
        console.log(`ℹ️ Nenhuma geocodificação pendente encontrada`);
      }

    } catch (error) {
      console.error('❌ Erro no job de geocodificação:', error);
      this.errorCount++;
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Verificar se deve executar na inicialização
   */
  async checkAndRunInitial() {
    try {
      // Verificar se há confirmações pendentes
      const { DigitalConfirmation } = require('../models');
      const pendingCount = await DigitalConfirmation.count({
        where: {
          geocodingStatus: 'pending',
          status: 'confirmed'
        }
      });

      if (pendingCount > 0) {
        console.log(`🔄 Encontradas ${pendingCount} confirmações pendentes de geocodificação`);
        console.log('🚀 Executando processamento inicial...');
        await this.executeJob();
      } else {
        console.log('✅ Nenhuma confirmação pendente de geocodificação');
      }
    } catch (error) {
      console.error('❌ Erro na verificação inicial:', error);
    }
  }

  /**
   * Atualizar próxima execução
   */
  updateNextRun() {
    if (this.job) {
      // Calcular próxima execução (30 minutos a partir de agora)
      this.nextRun = new Date(Date.now() + 30 * 60 * 1000);
    }
  }

  /**
   * Obter status do job
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      lastRun: this.lastRun,
      nextRun: this.nextRun,
      processedCount: this.processedCount,
      errorCount: this.errorCount,
      isScheduled: this.job ? this.job.running : false
    };
  }
}

module.exports = new GeocodingJob();
