const express = require('express');
const router = express.Router();
const backupService = require('../services/backup.service');
const recoveryService = require('../services/recovery.service');
const autoBackupService = require('../services/autoBackup.service');
const { authenticateToken, requireMasterUser } = require('../middleware/auth');
const { backupLimiter, suspiciousActivityDetector } = require('../middleware/rateLimiting');

// Middleware para verificar se é usuário master
router.use(authenticateToken);
router.use(requireMasterUser);

// GET /api/backup/health - Verificar saúde do sistema de backup
router.get('/health', async (req, res) => {
  try {
    const health = await autoBackupService.getBackupHealth();
    res.json({
      success: true,
      data: health
    });
  } catch (error) {
    console.error('Erro ao verificar saúde do backup:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao verificar saúde do sistema de backup',
      error: error.message
    });
  }
});

// GET /api/backup/status - Status do serviço de backup automático
router.get('/status', async (req, res) => {
  try {
    const status = autoBackupService.getStatus();
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('Erro ao obter status do backup:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao obter status do backup',
      error: error.message
    });
  }
});

// GET /api/backup/list - Listar backups disponíveis
router.get('/list', async (req, res) => {
  try {
    const backups = await recoveryService.listAvailableBackups();
    res.json({
      success: true,
      data: backups
    });
  } catch (error) {
    console.error('Erro ao listar backups:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao listar backups',
      error: error.message
    });
  }
});

// POST /api/backup/create - Criar backup manual com rate limiting rigoroso
router.post('/create', suspiciousActivityDetector, backupLimiter, async (req, res) => {
  try {
    const { reason = 'manual' } = req.body;
    
    console.log(`🔄 Usuário ${req.user.email} solicitou backup manual`);
    
    const result = await backupService.createFullBackup(reason);
    
    res.json({
      success: true,
      message: 'Backup criado com sucesso',
      data: result
    });
  } catch (error) {
    console.error('Erro ao criar backup:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao criar backup',
      error: error.message
    });
  }
});

// POST /api/backup/verify/:backupId - Verificar integridade de um backup
router.post('/verify/:backupId', async (req, res) => {
  try {
    const { backupId } = req.params;
    
    console.log(`🔍 Usuário ${req.user.email} solicitou verificação do backup: ${backupId}`);
    
    const verification = await recoveryService.verifyBackupIntegrity(backupId);
    
    res.json({
      success: true,
      message: verification.isValid ? 'Backup íntegro' : 'Problemas encontrados no backup',
      data: verification
    });
  } catch (error) {
    console.error('Erro ao verificar backup:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao verificar integridade do backup',
      error: error.message
    });
  }
});

// POST /api/backup/recover/:backupId - Recuperar sistema de um backup com rate limiting rigoroso
router.post('/recover/:backupId', suspiciousActivityDetector, backupLimiter, async (req, res) => {
  try {
    const { backupId } = req.params;
    const { 
      skipSafetyBackup = false, 
      skipDatabase = false, 
      skipFiles = false 
    } = req.body;
    
    console.log(`⚠️ Usuário ${req.user.email} solicitou recuperação do backup: ${backupId}`);
    
    // Verificar se é uma operação muito perigosa
    if (!skipSafetyBackup) {
      console.log('🛡️ Criando backup de segurança antes da recuperação...');
    }
    
    const result = await recoveryService.performFullRecovery(backupId, {
      skipSafetyBackup,
      skipDatabase,
      skipFiles
    });
    
    res.json({
      success: true,
      message: 'Recuperação realizada com sucesso',
      data: result
    });
  } catch (error) {
    console.error('Erro na recuperação:', error);
    res.status(500).json({
      success: false,
      message: 'Erro na recuperação do sistema',
      error: error.message
    });
  }
});

// POST /api/backup/recover-selective/:backupId - Recuperação seletiva
router.post('/recover-selective/:backupId', async (req, res) => {
  try {
    const { backupId } = req.params;
    const { tables = [] } = req.body;
    
    if (!Array.isArray(tables) || tables.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'É necessário especificar as tabelas para recuperação seletiva'
      });
    }
    
    console.log(`🎯 Usuário ${req.user.email} solicitou recuperação seletiva: ${tables.join(', ')}`);
    
    const result = await recoveryService.performSelectiveRecovery(backupId, tables);
    
    res.json({
      success: true,
      message: 'Recuperação seletiva realizada com sucesso',
      data: result
    });
  } catch (error) {
    console.error('Erro na recuperação seletiva:', error);
    res.status(500).json({
      success: false,
      message: 'Erro na recuperação seletiva',
      error: error.message
    });
  }
});

// POST /api/backup/service/start - Iniciar serviço de backup automático
router.post('/service/start', async (req, res) => {
  try {
    console.log(`🚀 Usuário ${req.user.email} iniciou o serviço de backup automático`);
    
    autoBackupService.start();
    
    res.json({
      success: true,
      message: 'Serviço de backup automático iniciado'
    });
  } catch (error) {
    console.error('Erro ao iniciar serviço de backup:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao iniciar serviço de backup automático',
      error: error.message
    });
  }
});

// POST /api/backup/service/stop - Parar serviço de backup automático
router.post('/service/stop', async (req, res) => {
  try {
    console.log(`🛑 Usuário ${req.user.email} parou o serviço de backup automático`);
    
    autoBackupService.stop();
    
    res.json({
      success: true,
      message: 'Serviço de backup automático parado'
    });
  } catch (error) {
    console.error('Erro ao parar serviço de backup:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao parar serviço de backup automático',
      error: error.message
    });
  }
});

// POST /api/backup/service/schedule - Configurar agendamento
router.post('/service/schedule', async (req, res) => {
  try {
    const { cronExpression } = req.body;
    
    if (!cronExpression) {
      return res.status(400).json({
        success: false,
        message: 'Expressão cron é obrigatória'
      });
    }
    
    console.log(`📅 Usuário ${req.user.email} alterou agendamento para: ${cronExpression}`);
    
    autoBackupService.setSchedule(cronExpression);
    
    res.json({
      success: true,
      message: 'Agendamento de backup atualizado'
    });
  } catch (error) {
    console.error('Erro ao configurar agendamento:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao configurar agendamento de backup',
      error: error.message
    });
  }
});

// GET /api/backup/logs - Obter logs recentes
router.get('/logs', async (req, res) => {
  try {
    const { lines = 100 } = req.query;
    const logs = autoBackupService.getRecentLogs(parseInt(lines));
    
    res.json({
      success: true,
      data: {
        logs,
        totalLines: logs.length
      }
    });
  } catch (error) {
    console.error('Erro ao obter logs:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao obter logs de backup',
      error: error.message
    });
  }
});

// POST /api/backup/critical-operation - Backup antes de operação crítica
router.post('/critical-operation', async (req, res) => {
  try {
    const { operation, context = {} } = req.body;
    
    if (!operation) {
      return res.status(400).json({
        success: false,
        message: 'Operação é obrigatória'
      });
    }
    
    const result = await autoBackupService.performCriticalOperationBackup(operation, context);
    
    if (result) {
      res.json({
        success: true,
        message: 'Backup pré-operação criado com sucesso',
        data: result
      });
    } else {
      res.json({
        success: true,
        message: 'Operação não requer backup',
        data: null
      });
    }
  } catch (error) {
    console.error('Erro no backup pré-operação:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao criar backup pré-operação',
      error: error.message
    });
  }
});

module.exports = router;
