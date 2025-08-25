/**
 * Serviço de fila de emails para importação em massa
 * NOTA: Sistema migrado para WhatsApp - Este serviço é mantido apenas para compatibilidade
 */

// Fila em memória (simulada)
const emailQueue = [];
const emailStats = {
  sent: 0,
  failed: 0,
  pending: 0
};

/**
 * Adiciona email à fila (DESABILITADO - Sistema migrado para WhatsApp)
 */
const queueConfirmationEmail = async (emailData) => {
  try {
    console.log('⚠️ [EMAIL QUEUE] Sistema migrado para WhatsApp - Email não será enviado');
    console.log('📧 [EMAIL QUEUE] Dados do email (ignorados):', {
      to: emailData.email,
      type: emailData.type || 'confirmation'
    });

    // Simular sucesso para manter compatibilidade
    const emailJob = {
      id: `disabled_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'disabled',
      data: emailData,
      status: 'disabled',
      createdAt: new Date()
    };

    emailStats.sent++; // Simular como enviado para não quebrar estatísticas

    return emailJob.id;
  } catch (error) {
    console.error('❌ [EMAIL QUEUE] Erro ao simular enfileiramento:', error);
    emailStats.failed++;
    throw error;
  }
};

/**
 * Adiciona múltiplos emails à fila (DESABILITADO)
 */
const queueBulkConfirmationEmails = async (emailsData) => {
  try {
    console.log(`⚠️ [EMAIL QUEUE] Sistema migrado para WhatsApp - ${emailsData.length} emails não serão enviados`);
    
    const results = [];
    for (const emailData of emailsData) {
      const jobId = await queueConfirmationEmail(emailData);
      results.push({
        jobId,
        email: emailData.email,
        status: 'disabled'
      });
    }

    return results;
  } catch (error) {
    console.error('❌ [EMAIL QUEUE] Erro no processamento em lote:', error);
    throw error;
  }
};

/**
 * Obtém estatísticas da fila
 */
const getQueueStats = () => {
  return {
    ...emailStats,
    queueLength: 0,
    processing: 0,
    isProcessing: false,
    note: 'Sistema migrado para WhatsApp - Emails desabilitados'
  };
};

/**
 * Limpa a fila (não faz nada)
 */
const clearQueue = () => {
  console.log('⚠️ [EMAIL QUEUE] Limpeza de fila solicitada - Sistema migrado para WhatsApp');
  return { cleared: 0, note: 'Sistema migrado para WhatsApp' };
};

/**
 * Obtém jobs por status (retorna vazio)
 */
const getJobsByStatus = (status) => {
  console.log(`⚠️ [EMAIL QUEUE] Busca por jobs com status '${status}' - Sistema migrado para WhatsApp`);
  return [];
};

/**
 * Remove job (não faz nada)
 */
const removeJob = (jobId) => {
  console.log(`⚠️ [EMAIL QUEUE] Remoção de job '${jobId}' solicitada - Sistema migrado para WhatsApp`);
  return { removed: false, note: 'Sistema migrado para WhatsApp' };
};

/**
 * Processa fila (não faz nada)
 */
const processQueue = () => {
  console.log('⚠️ [EMAIL QUEUE] Processamento de fila solicitado - Sistema migrado para WhatsApp');
  return Promise.resolve();
};

/**
 * Inicialização do serviço
 */
const initializeEmailQueue = () => {
  console.log('📧 [EMAIL QUEUE] Serviço de fila de emails inicializado (DESABILITADO - Sistema migrado para WhatsApp)');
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
