const autoBackupService = require('../services/autoBackup.service');
const logger = require('../utils/logger');

// Middleware para backup antes de operações críticas
const backupBeforeCriticalOperation = (operation) => {
  return async (req, res, next) => {
    try {
      // Verificar se é uma operação crítica
      const criticalOperations = [
        'employee.delete',
        'company.delete', 
        'user.delete',
        'equipment.delete'
      ];

      if (criticalOperations.includes(operation)) {
        logger.security(`Operação crítica detectada: ${operation} - criando backup...`);
        
        const context = {
          userId: req.user?.id,
          userEmail: req.user?.email,
          operation,
          timestamp: new Date().toISOString(),
          requestBody: req.body,
          requestParams: req.params
        };

        try {
          await autoBackupService.performCriticalOperationBackup(operation, context);
          console.log(`✅ Backup pré-operação criado para: ${operation}`);
        } catch (backupError) {
          console.error(`❌ Erro ao criar backup pré-operação:`, backupError);
          
          // Em produção, você pode querer bloquear a operação se o backup falhar
          if (process.env.NODE_ENV === 'production' && process.env.REQUIRE_BACKUP_FOR_CRITICAL_OPS === 'true') {
            return res.status(500).json({
              success: false,
              message: 'Operação bloqueada: falha ao criar backup de segurança',
              error: 'BACKUP_REQUIRED'
            });
          }
        }
      }

      next();
    } catch (error) {
      console.error('Erro no middleware de backup:', error);
      next(); // Continuar mesmo com erro no backup
    }
  };
};

// Middleware para log de operações importantes
const logOperation = (operation) => {
  return (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function(data) {
      // Log da operação após conclusão
      const success = res.statusCode >= 200 && res.statusCode < 300;
      
      if (success) {
        logger.audit(`Operação concluída: ${operation}`, { userEmail: req.user?.email });
        autoBackupService.log(`Operação ${operation} concluída com sucesso por ${req.user?.email || 'usuário desconhecido'}`);
      } else {
        logger.error(`Operação falhou: ${operation}`, { userEmail: req.user?.email, status: res.statusCode });
        autoBackupService.log(`Operação ${operation} falhou para ${req.user?.email || 'usuário desconhecido'} - Status: ${res.statusCode}`, 'ERROR');
      }
      
      originalSend.call(this, data);
    };
    
    next();
  };
};

// Middleware para verificar saúde do sistema de backup
const checkBackupHealth = async (req, res, next) => {
  try {
    // Verificar apenas uma vez por hora para não sobrecarregar
    const lastCheck = checkBackupHealth.lastCheck || 0;
    const now = Date.now();
    
    if (now - lastCheck > 60 * 60 * 1000) { // 1 hora
      const health = await autoBackupService.getBackupHealth();
      
      if (health.status === 'critical') {
        console.warn('⚠️ Sistema de backup em estado crítico:', health.issues);
        autoBackupService.log(`Sistema de backup em estado crítico: ${health.issues.join(', ')}`, 'WARN');
      }
      
      checkBackupHealth.lastCheck = now;
    }
    
    next();
  } catch (error) {
    console.error('Erro ao verificar saúde do backup:', error);
    next(); // Continuar mesmo com erro
  }
};

module.exports = {
  backupBeforeCriticalOperation,
  logOperation,
  checkBackupHealth
};
