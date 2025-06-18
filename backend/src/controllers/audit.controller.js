const { AuditLog, User, Company, Unit } = require('../models');
const { Op } = require('sequelize');
const cacheService = require('../services/cacheService');

// Obter logs de auditoria com filtros
exports.getAuditLogs = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 50,
      startDate,
      endDate,
      action,
      resourceType,
      userId,
      search
    } = req.query;

    // Debug: Log dos filtros recebidos (apenas em desenvolvimento)
    const logger = require('../utils/logger');
    logger.debug('Filtros de auditoria recebidos', {
      page, limit, startDate, endDate, action, resourceType, userId, search
    });

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Construir filtros
    const whereClause = {
      companyId: company.id
    };

    // Filtro por data
    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        whereClause.createdAt[Op.gte] = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        whereClause.createdAt[Op.lte] = end;
      }
    }

    // Filtro por ação
    if (action && action !== 'ALL') {
      whereClause.action = action;
    }

    // Filtro por tipo de recurso
    if (resourceType && resourceType !== 'ALL') {
      whereClause.resourceType = resourceType;
    }

    // Filtro por usuário
    if (userId) {
      whereClause.userId = userId;
    }

    // Busca textual
    if (search) {
      whereClause[Op.or] = [
        { description: { [Op.iLike]: `%${search}%` } },
        { resourceName: { [Op.iLike]: `%${search}%` } },
        { userEmail: { [Op.iLike]: `%${search}%` } }
      ];
    }

    // Calcular offset
    const offset = (page - 1) * limit;

    // Debug: Log da query construída
    console.log('🔍 WhereClause construída:', JSON.stringify(whereClause, null, 2));

    // Buscar logs com informações do usuário
    const { count, rows: auditLogs } = await AuditLog.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'email', 'name'],
          required: false
        },
        {
          model: Unit,
          as: 'unit',
          attributes: ['id', 'name'],
          required: false
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    // Calcular informações de paginação
    const totalPages = Math.ceil(count / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return res.status(200).json({
      success: true,
      data: auditLogs,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalItems: count,
        itemsPerPage: parseInt(limit),
        hasNextPage,
        hasPrevPage
      },
      filters: {
        startDate,
        endDate,
        action,
        resourceType,
        userId,
        search
      }
    });
  } catch (error) {
    next(error);
  }
};

// Obter estatísticas de auditoria
exports.getAuditStats = async (req, res, next) => {
  try {
    const { period = '30' } = req.query; // dias

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Verificar cache primeiro
    const cacheKey = cacheService.getAuditStatsKey(company.id, period);
    const cachedStats = await cacheService.get(cacheKey);

    if (cachedStats) {
      return res.status(200).json({
        success: true,
        data: cachedStats,
        cached: true,
        period: parseInt(period)
      });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    const whereClause = {
      companyId: company.id,
      createdAt: {
        [Op.gte]: startDate
      }
    };

    // Total de ações no período
    const totalActions = await AuditLog.count({
      where: whereClause
    });

    // Ações por tipo
    const actionsByType = await AuditLog.findAll({
      where: whereClause,
      attributes: [
        'action',
        [AuditLog.sequelize.fn('COUNT', AuditLog.sequelize.col('action')), 'count']
      ],
      group: ['action'],
      order: [[AuditLog.sequelize.fn('COUNT', AuditLog.sequelize.col('action')), 'DESC']]
    });

    // Ações por usuário
    const actionsByUser = await AuditLog.findAll({
      where: whereClause,
      attributes: [
        'userEmail',
        'userName',
        [AuditLog.sequelize.fn('COUNT', AuditLog.sequelize.col('userEmail')), 'count']
      ],
      group: ['userEmail', 'userName'],
      order: [[AuditLog.sequelize.fn('COUNT', AuditLog.sequelize.col('userEmail')), 'DESC']],
      limit: 10
    });

    // Ações por dia (últimos 7 dias)
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const startOfDay = new Date(date.setHours(0, 0, 0, 0));
      const endOfDay = new Date(date.setHours(23, 59, 59, 999));

      const count = await AuditLog.count({
        where: {
          ...whereClause,
          createdAt: {
            [Op.between]: [startOfDay, endOfDay]
          }
        }
      });

      last7Days.push({
        date: startOfDay.toISOString().split('T')[0],
        count
      });
    }

    // Ações mais recentes
    const recentActions = await AuditLog.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'email', 'name'],
          required: false
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: 5
    });

    const statsData = {
      totalActions,
      actionsByType: actionsByType.map(item => ({
        action: item.action,
        count: parseInt(item.dataValues.count),
        label: getActionLabel(item.action)
      })),
      actionsByUser: actionsByUser.map(item => ({
        userEmail: item.userEmail,
        userName: item.userName || item.userEmail,
        count: parseInt(item.dataValues.count)
      })),
      actionsPerDay: last7Days,
      recentActions: recentActions.map(log => ({
        id: log.id,
        action: log.action,
        actionLabel: getActionLabel(log.action),
        description: log.description,
        userEmail: log.userEmail,
        userName: log.userName,
        createdAt: log.createdAt,
        success: log.success
      }))
    };

    // Salvar no cache por 5 minutos
    await cacheService.set(cacheKey, statsData, 300);

    return res.status(200).json({
      success: true,
      data: statsData,
      cached: false,
      period: parseInt(period)
    });
  } catch (error) {
    next(error);
  }
};

// Obter detalhes de um log específico
exports.getAuditLogDetails = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    const auditLog = await AuditLog.findOne({
      where: {
        id,
        companyId: company.id
      },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'email', 'name'],
          required: false
        },
        {
          model: Unit,
          as: 'unit',
          attributes: ['id', 'name'],
          required: false
        }
      ]
    });

    if (!auditLog) {
      return res.status(404).json({
        success: false,
        message: 'Log de auditoria não encontrado'
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        ...auditLog.toJSON(),
        actionLabel: getActionLabel(auditLog.action),
        resourceTypeLabel: getResourceTypeLabel(auditLog.resourceType)
      }
    });
  } catch (error) {
    next(error);
  }
};

// Função auxiliar para obter labels das ações
function getActionLabel(action) {
  const actionLabels = {
    'LOGIN': 'Login',
    'LOGOUT': 'Logout',
    'EMPLOYEE_CREATE': 'Funcionário Criado',
    'EMPLOYEE_UPDATE': 'Funcionário Atualizado',
    'EMPLOYEE_DELETE': 'Funcionário Excluído',
    'EPI_DELIVERY_CREATE': 'Entrega de EPI',
    'EPI_DELIVERY_UPDATE': 'Entrega de EPI Atualizada',
    'EPI_DELIVERY_DELETE': 'Entrega de EPI Excluída',
    'EQUIPMENT_CREATE': 'Equipamento Criado',
    'EQUIPMENT_UPDATE': 'Equipamento Atualizado',
    'EQUIPMENT_DELETE': 'Equipamento Excluído',
    'ALERT_RESOLVE': 'Alerta Resolvido',
    'REPORT_GENERATE': 'Relatório Gerado',
    'PROFILE_UPDATE': 'Perfil Atualizado',
    'PASSWORD_CHANGE': 'Senha Alterada',
    'UNIT_CREATE': 'Unidade Criada',
    'UNIT_UPDATE': 'Unidade Atualizada',
    'UNIT_DELETE': 'Unidade Excluída'
  };
  return actionLabels[action] || action;
}

// Função auxiliar para obter labels dos tipos de recurso
function getResourceTypeLabel(resourceType) {
  const resourceLabels = {
    'USER': 'Usuário',
    'EMPLOYEE': 'Funcionário',
    'EQUIPMENT': 'Equipamento',
    'EPI_DELIVERY': 'Entrega de EPI',
    'ALERT': 'Alerta',
    'REPORT': 'Relatório',
    'UNIT': 'Unidade',
    'SYSTEM': 'Sistema'
  };
  return resourceLabels[resourceType] || resourceType;
}
