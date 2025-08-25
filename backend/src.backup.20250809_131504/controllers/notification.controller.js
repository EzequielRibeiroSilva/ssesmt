const notificationService = require('../services/notificationService');
const notificationJob = require('../jobs/notificationJob');
const AuditService = require('../services/auditService');
const { DigitalConfirmation } = require('../models');
const { Op } = require('sequelize');

/**
 * Obter estatísticas de notificações
 */
exports.getNotificationStats = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem ver estatísticas de notificações.'
      });
    }

    const { unitId } = req.query;

    // Obter company ID do usuário
    const companyId = req.user.Company?.id;

    const stats = await notificationService.getNotificationStats(companyId, unitId);

    return res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('❌ Erro ao obter estatísticas de notificações:', error);
    next(error);
  }
};

/**
 * Executar job de notificações manualmente
 */
exports.runNotificationJob = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem executar jobs manualmente.'
      });
    }

    // Executar job manualmente
    await notificationJob.runManually();

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'RUN_NOTIFICATION_JOB',
      resourceType: 'SYSTEM',
      description: 'Job de notificações executado manualmente',
      req,
      success: true
    });

    return res.status(200).json({
      success: true,
      message: 'Job de notificações executado com sucesso'
    });
  } catch (error) {
    console.error('❌ Erro ao executar job de notificações:', error);
    
    // Log de auditoria para falha
    try {
      await AuditService.log({
        user: req.user,
        action: 'RUN_NOTIFICATION_JOB',
        resourceType: 'SYSTEM',
        description: 'Falha ao executar job de notificações manualmente',
        req,
        success: false
      });
    } catch (auditError) {
      console.error('Erro no log de auditoria:', auditError);
    }

    next(error);
  }
};

/**
 * Obter status do job de notificações
 */
exports.getJobStatus = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem ver status de jobs.'
      });
    }

    const status = notificationJob.getStatus();
    
    return res.status(200).json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('❌ Erro ao obter status do job:', error);
    next(error);
  }
};

/**
 * Processar notificações específicas
 */
exports.processNotifications = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem processar notificações.'
      });
    }

    const { type } = req.body;
    let result;

    switch (type) {
      case 'reminders':
        result = await notificationService.processConfirmationReminders();
        break;
      case 'expired':
        result = await notificationService.processExpiredConfirmations();
        break;
      case 'system_alerts':
        result = await notificationService.processSystemAlerts();
        break;
      case 'all':
        result = await notificationService.processAllNotifications();
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Tipo de notificação inválido. Use: reminders, expired, system_alerts ou all'
        });
    }

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'PROCESS_NOTIFICATIONS',
      resourceType: 'SYSTEM',
      description: `Notificações processadas: ${type}`,
      newValues: result,
      req,
      success: true
    });

    return res.status(200).json({
      success: true,
      data: result,
      message: `Notificações do tipo '${type}' processadas com sucesso`
    });
  } catch (error) {
    console.error('❌ Erro ao processar notificações:', error);
    
    // Log de auditoria para falha
    try {
      await AuditService.log({
        user: req.user,
        action: 'PROCESS_NOTIFICATIONS',
        resourceType: 'SYSTEM',
        description: 'Falha ao processar notificações',
        req,
        success: false
      });
    } catch (auditError) {
      console.error('Erro no log de auditoria:', auditError);
    }

    next(error);
  }
};

/**
 * Obter configurações de notificação
 */
exports.getNotificationSettings = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem ver configurações.'
      });
    }

    const settings = {
      reminderSchedule: {
        firstReminder: 5, // dias
        secondReminder: 2, // dias
        urgentReminder: 1, // dia
        expiredNotification: 0 // no vencimento
      },
      jobSchedule: {
        frequency: 'every 4 hours',
        cronExpression: '0 */4 * * *',
        timezone: 'America/Sao_Paulo'
      },
      emailSettings: {
        fromName: 'SSESMT - Sistema de Segurança',
        replyTo: 'noreply@ssesmt.com'
      }
    };

    return res.status(200).json({
      success: true,
      data: settings
    });
  } catch (error) {
    console.error('❌ Erro ao obter configurações:', error);
    next(error);
  }
};

/**
 * Resetar estatísticas do job
 */
exports.resetJobStats = async (req, res, next) => {
  try {
    // Verificar se é admin master
    if (req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas usuários master podem resetar estatísticas.'
      });
    }

    notificationJob.resetStats();

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'RESET_NOTIFICATION_STATS',
      resourceType: 'SYSTEM',
      description: 'Estatísticas do job de notificações resetadas',
      req,
      success: true
    });

    return res.status(200).json({
      success: true,
      message: 'Estatísticas resetadas com sucesso'
    });
  } catch (error) {
    console.error('❌ Erro ao resetar estatísticas:', error);
    next(error);
  }
};

/**
 * Obter histórico de notificações
 */
exports.getNotificationHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, type, status, startDate, endDate } = req.query;
    const companyId = req.user.Company?.id;

    const { DigitalConfirmation, Employee, Unit } = require('../models');
    const { Op } = require('sequelize');

    // Construir filtros
    const whereClause = {
      CompanyId: companyId
    };

    if (type) {
      whereClause.type = type;
    }

    if (status) {
      whereClause.status = status;
    }

    if (startDate && endDate) {
      whereClause.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    // Buscar confirmações com paginação
    const offset = (page - 1) * limit;
    const { count, rows: confirmations } = await DigitalConfirmation.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Employee,
          as: 'Employee',
          attributes: ['id', 'name', 'matricula'],
          include: [
            {
              model: Unit,
              as: 'unit',
              attributes: ['id', 'name']
            }
          ]
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    return res.status(200).json({
      success: true,
      data: confirmations,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('❌ Erro ao obter histórico de notificações:', error);
    next(error);
  }
};

/**
 * Obter métricas de performance
 */
exports.getPerformanceMetrics = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem ver métricas.'
      });
    }

    const now = new Date();
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const companyId = req.user.Company?.id;

    // Inicializar métricas com valores padrão
    let confirmationRate7Days = [];
    let confirmationRate30Days = [];
    let avgConfirmationTime = [{ avgSeconds: 0 }];

    try {
      // Métricas de confirmação dos últimos 7 dias
      confirmationRate7Days = await DigitalConfirmation.findAll({
        where: {
          CompanyId: companyId,
          createdAt: { [Op.gte]: last7Days }
        },
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', '*'), 'count']
        ],
        group: ['status'],
        raw: true
      });
    } catch (error) {
      console.error('❌ Erro ao obter métricas de 7 dias:', error);
    }

    try {
      // Métricas de confirmação dos últimos 30 dias
      confirmationRate30Days = await DigitalConfirmation.findAll({
        where: {
          CompanyId: companyId,
          createdAt: { [Op.gte]: last30Days }
        },
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', '*'), 'count']
        ],
        group: ['status'],
        raw: true
      });
    } catch (error) {
      console.error('❌ Erro ao obter métricas de 30 dias:', error);
    }

    try {
      // Tempo médio de confirmação (em segundos)
      const avgResult = await DigitalConfirmation.findAll({
        where: {
          CompanyId: companyId,
          status: 'confirmed',
          confirmedAt: { [Op.not]: null }
        },
        attributes: [
          [require('sequelize').fn('AVG',
            require('sequelize').literal('EXTRACT(EPOCH FROM ("confirmedAt" - "createdAt"))')
          ), 'avgSeconds']
        ],
        raw: true
      });

      if (avgResult && avgResult.length > 0) {
        avgConfirmationTime = avgResult;
      }
    } catch (error) {
      console.error('❌ Erro ao calcular tempo médio de confirmação:', error);
    }

    const metrics = {
      confirmationRates: {
        last7Days: confirmationRate7Days,
        last30Days: confirmationRate30Days
      },
      averageConfirmationTime: avgConfirmationTime[0]?.avgSeconds || 0
    };

    return res.status(200).json({
      success: true,
      data: metrics
    });
  } catch (error) {
    console.error('❌ Erro ao obter métricas de performance:', error);
    next(error);
  }
};
