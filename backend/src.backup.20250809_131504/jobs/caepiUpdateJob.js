const cron = require('node-cron');
const caepiService = require('../services/caepiService');
const logger = require('../utils/logger');

class CaepiUpdateJob {
  constructor() {
    this.isRunning = false;
    this.lastUpdate = null;
    this.nextUpdate = null;
    this.updateCount = 0;
    this.errorCount = 0;
  }

  /**
   * Inicia o job de atualização automática
   * Executa a cada 3 dias às 02:00 (horário de Brasília)
   */
  start() {
    try {
      // Agendar para executar a cada 3 dias às 02:00
      // Cron pattern: '0 2 */3 * *' = minuto 0, hora 2, a cada 3 dias
      const cronPattern = '0 2 */3 * *';
      
      logger.info('🔄 Iniciando job de atualização CAEPI...');
      
      const task = cron.schedule(cronPattern, async () => {
        await this.executeUpdate();
      }, {
        scheduled: true,
        timezone: 'America/Sao_Paulo'
      });

      // Calcular próxima execução
      this.calculateNextExecution();
      
      logger.info('📅 Job de atualização CAEPI agendado para: ' + cronPattern + ' (horário de Brasília)');
      logger.info('⏰ Próxima execução: ' + this.nextUpdate);
      
      // Executar uma vez na inicialização se nunca foi executado
      this.executeInitialUpdate();
      
      return task;
    } catch (error) {
      logger.error('Erro ao iniciar job de atualização CAEPI:', error);
      throw error;
    }
  }

  /**
   * Calcula a próxima execução do job
   */
  calculateNextExecution() {
    const now = new Date();
    const next = new Date();
    
    // Próxima execução às 02:00
    next.setHours(2, 0, 0, 0);
    
    // Se já passou das 02:00 hoje, agendar para daqui a 3 dias
    if (now.getHours() >= 2) {
      next.setDate(next.getDate() + 3);
    }
    
    this.nextUpdate = next.toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  /**
   * Executa atualização inicial se necessário
   */
  async executeInitialUpdate() {
    try {
      // Verificar se já existe dados na base
      const existingData = await caepiService.findCertificateByCA('test');
      
      if (!existingData) {
        logger.info('🔄 Executando atualização inicial dos dados CAEPI...');
        await this.executeUpdate();
      } else {
        logger.info('ℹ️  Dados CAEPI já existem na base. Aguardando próxima atualização agendada.');
      }
    } catch (error) {
      logger.warn('Erro na verificação inicial dos dados CAEPI:', error);
    }
  }

  /**
   * Executa a atualização dos dados CAEPI
   */
  async executeUpdate() {
    if (this.isRunning) {
      logger.warn('Job de atualização CAEPI já está em execução. Pulando...');
      return;
    }

    this.isRunning = true;
    const startTime = new Date();

    try {
      logger.info('🚀 Iniciando atualização automática dos dados CAEPI...');
      
      const result = await caepiService.updateCaepiData();
      
      this.lastUpdate = new Date();
      this.updateCount++;
      this.calculateNextExecution();
      
      const duration = (new Date() - startTime) / 1000;
      
      logger.info(`✅ Atualização CAEPI concluída com sucesso!`);
      logger.info(`📊 Registros processados: ${result.recordCount}`);
      logger.info(`📡 Fonte dos dados: ${result.source}`);
      logger.info(`🔗 URL da fonte: ${result.sourceUrl}`);
      logger.info(`⏱️  Tempo de execução: ${duration.toFixed(2)}s`);
      logger.info(`📈 Total de atualizações: ${this.updateCount}`);
      logger.info(`⏰ Próxima atualização: ${this.nextUpdate}`);
      
    } catch (error) {
      this.errorCount++;
      const duration = (new Date() - startTime) / 1000;
      
      logger.error('❌ Erro durante atualização automática CAEPI:', error);
      logger.error(`⏱️  Tempo até falha: ${duration.toFixed(2)}s`);
      logger.error(`📉 Total de erros: ${this.errorCount}`);
      
      // Se houver muitos erros consecutivos, pode implementar lógica de alerta
      if (this.errorCount >= 3) {
        logger.error('🚨 ALERTA: Múltiplas falhas na atualização CAEPI. Verificar conectividade e logs.');
      }
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Executa atualização manual (para testes ou forçar atualização)
   */
  async forceUpdate() {
    logger.info('🔧 Executando atualização manual dos dados CAEPI...');
    await this.executeUpdate();
  }

  /**
   * Retorna status do job
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      lastUpdate: this.lastUpdate,
      nextUpdate: this.nextUpdate,
      updateCount: this.updateCount,
      errorCount: this.errorCount
    };
  }

  /**
   * Para o job (para manutenção)
   */
  stop() {
    logger.info('⏹️  Parando job de atualização CAEPI...');
    // Implementar lógica de parada se necessário
  }
}

// Criar instância única
const caepiUpdateJob = new CaepiUpdateJob();

module.exports = caepiUpdateJob;
