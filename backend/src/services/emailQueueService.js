/**
 * Serviço de fila de emails para importação em massa
 */

const emailService = require('./emailService');

// Fila em memória (em produção, usar Redis ou similar)
const emailQueue = [];
const processingQueue = new Set();
const emailStats = {
  sent: 0,
  failed: 0,
  pending: 0
};

// Configurações
const BATCH_SIZE = 5; // Emails simultâneos
const RETRY_ATTEMPTS = 3;
const RETRY_DELAY = 5000; // 5 segundos
const RATE_LIMIT = 100; // emails por minuto

let isProcessing = false;
let lastProcessTime = 0;

/**
 * Adiciona email à fila
 */
const queueConfirmationEmail = async (emailData) => {
  try {
    const emailJob = {
      id: generateJobId(),
      type: 'confirmation',
      data: emailData,
      attempts: 0,
      maxAttempts: RETRY_ATTEMPTS,
      createdAt: new Date(),
      status: 'pending'
    };

    emailQueue.push(emailJob);
    emailStats.pending++;

    // Iniciar processamento se não estiver rodando
    if (!isProcessing) {
      processQueue();
    }

    return emailJob.id;
  } catch (error) {
    console.error('Erro ao enfileirar email:', error);
    throw error;
  }
};

/**
 * Adiciona múltiplos emails à fila
 */
const queueBulkConfirmationEmails = async (emailDataArray) => {
  try {
    const jobIds = [];
    
    for (const emailData of emailDataArray) {
      const jobId = await queueConfirmationEmail(emailData);
      jobIds.push(jobId);
    }

    return jobIds;
  } catch (error) {
    console.error('Erro ao enfileirar emails em massa:', error);
    throw error;
  }
};

/**
 * Processa a fila de emails
 */
const processQueue = async () => {
  if (isProcessing) return;
  
  isProcessing = true;
  
  try {
    while (emailQueue.length > 0) {
      // Verificar rate limiting
      const now = Date.now();
      const timeSinceLastProcess = now - lastProcessTime;
      const minInterval = (60 * 1000) / RATE_LIMIT; // Intervalo mínimo entre emails
      
      if (timeSinceLastProcess < minInterval) {
        await sleep(minInterval - timeSinceLastProcess);
      }

      // Processar lote
      const batch = emailQueue.splice(0, BATCH_SIZE);
      const promises = batch.map(job => processEmailJob(job));
      
      await Promise.allSettled(promises);
      
      lastProcessTime = Date.now();
      
      // Pequena pausa entre lotes
      await sleep(1000);
    }
  } catch (error) {
    console.error('Erro no processamento da fila:', error);
  } finally {
    isProcessing = false;
  }
};

/**
 * Processa um job de email individual
 */
const processEmailJob = async (job) => {
  try {
    if (processingQueue.has(job.id)) {
      return; // Job já está sendo processado
    }

    processingQueue.add(job.id);
    job.status = 'processing';
    job.attempts++;

    // Enviar email de confirmação
    const result = await sendConfirmationEmail(job.data);
    
    if (result.success) {
      job.status = 'completed';
      job.completedAt = new Date();
      emailStats.sent++;
      emailStats.pending--;
      
      console.log(`Email enviado com sucesso para: ${job.data.email}`);
    } else {
      throw new Error(result.error || 'Falha no envio do email');
    }
  } catch (error) {
    console.error(`Erro no envio do email (tentativa ${job.attempts}):`, error);
    
    if (job.attempts >= job.maxAttempts) {
      job.status = 'failed';
      job.failedAt = new Date();
      job.error = error.message;
      emailStats.failed++;
      emailStats.pending--;
    } else {
      // Reagendar para retry
      job.status = 'pending';
      setTimeout(() => {
        emailQueue.push(job);
      }, RETRY_DELAY);
    }
  } finally {
    processingQueue.delete(job.id);
  }
};

/**
 * Envia email de confirmação
 */
const sendConfirmationEmail = async (emailData) => {
  try {
    const { email, name, unitName } = emailData;
    
    const subject = 'Confirmação de Criação da Ficha de EPI - SSESMT';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #366092; color: white; padding: 20px; text-align: center;">
          <h1>SSESMT - Sistema de Segurança do Trabalho</h1>
        </div>
        
        <div style="padding: 20px; background-color: #f9f9f9;">
          <h2>Olá, ${name}!</h2>
          
          <p>Sua ficha de EPI foi criada com sucesso no sistema SSESMT da unidade <strong>${unitName}</strong>.</p>
          
          <div style="background-color: white; padding: 15px; border-left: 4px solid #366092; margin: 20px 0;">
            <h3>Informações Importantes:</h3>
            <ul>
              <li>Sua ficha de EPI está ativa no sistema</li>
              <li>Você receberá notificações sobre entregas e devoluções de equipamentos</li>
              <li>Mantenha seus dados sempre atualizados</li>
            </ul>
          </div>
          
          <p>Em caso de dúvidas, entre em contato com o setor de Segurança do Trabalho da sua unidade.</p>
          
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">
          
          <p style="font-size: 12px; color: #666;">
            Este é um email automático. Não responda a esta mensagem.<br>
            SSESMT - Sistema de Segurança do Trabalho
          </p>
        </div>
      </div>
    `;

    const result = await emailService.sendEmail({
      to: email,
      subject,
      html
    });

    return { success: true, result };
  } catch (error) {
    console.error('Erro no envio do email:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Obtém estatísticas da fila
 */
const getQueueStats = () => {
  return {
    ...emailStats,
    queueLength: emailQueue.length,
    processing: processingQueue.size,
    isProcessing
  };
};

/**
 * Limpa fila (apenas para desenvolvimento/testes)
 */
const clearQueue = () => {
  emailQueue.length = 0;
  processingQueue.clear();
  emailStats.sent = 0;
  emailStats.failed = 0;
  emailStats.pending = 0;
  isProcessing = false;
};

/**
 * Obtém jobs por status
 */
const getJobsByStatus = (status) => {
  return emailQueue.filter(job => job.status === status);
};

/**
 * Remove job da fila
 */
const removeJob = (jobId) => {
  const index = emailQueue.findIndex(job => job.id === jobId);
  if (index !== -1) {
    const job = emailQueue[index];
    emailQueue.splice(index, 1);
    
    if (job.status === 'pending') {
      emailStats.pending--;
    }
    
    return true;
  }
  return false;
};

/**
 * Funções utilitárias
 */
const generateJobId = () => {
  return `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

const sleep = (ms) => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

/**
 * Inicialização do serviço
 */
const initializeEmailQueue = () => {
  console.log('📧 Serviço de fila de emails inicializado');
  
  // Processar fila a cada 30 segundos se houver emails pendentes
  setInterval(() => {
    if (emailQueue.length > 0 && !isProcessing) {
      processQueue();
    }
  }, 30000);
};

// Auto-inicializar
initializeEmailQueue();

module.exports = {
  queueConfirmationEmail,
  queueBulkConfirmationEmails,
  getQueueStats,
  clearQueue,
  getJobsByStatus,
  removeJob,
  processQueue
};
