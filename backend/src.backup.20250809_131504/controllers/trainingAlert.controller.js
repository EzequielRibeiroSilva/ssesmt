const { TrainingAlert, TrainingDelivery, Training, Employee, Company, Unit, User } = require('../models');
const TrainingAlertService = require('../services/trainingAlertService');
const AuditService = require('../services/auditService');
const { Op } = require('sequelize');

// Obter todos os alertas de treinamento da empresa
exports.getAllTrainingAlerts = async (req, res, next) => {
  try {
    const { unitId, status = 'pending', priority, page = 1, limit = 10 } = req.query;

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

    // Construir filtros para funcionários
    const employeeWhere = { CompanyId: company.id };
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    // Construir filtros para alertas
    const alertWhere = {};
    if (status) {
      alertWhere.status = status;
    }
    if (priority) {
      alertWhere.priority = priority;
    }

    // Paginação
    const offset = (page - 1) * limit;

    const { count, rows: alerts } = await TrainingAlert.findAndCountAll({
      where: alertWhere,
      include: [
        {
          model: Employee,
          as: 'employee',
          where: employeeWhere,
          attributes: ['id', 'name', 'matricula', 'setor', 'funcao', 'UnitId'],
          include: [
            {
              model: Unit,
              as: 'unit',
              attributes: ['id', 'name', 'cnpj', 'isMainUnit'],
              required: false
            }
          ]
        },
        {
          model: TrainingDelivery,
          as: 'trainingDelivery',
          include: [
            {
              model: Training,
              as: 'training',
              attributes: ['id', 'name', 'category', 'normativeReference']
            }
          ]
        }
      ],
      order: [['dueDate', 'ASC'], ['priority', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    return res.status(200).json({
      success: true,
      count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: alerts,
      filters: {
        unitId: unitId || null,
        status,
        priority: priority || null
      }
    });
  } catch (error) {
    next(error);
  }
};

// Obter alertas pendentes (para sidebar e dashboard)
exports.getPendingTrainingAlerts = async (req, res, next) => {
  try {
    const { unitId } = req.query;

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

    // Construir filtros para funcionários
    const employeeWhere = { CompanyId: company.id };
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    // Buscar alertas pendentes
    const alerts = await TrainingAlert.findAll({
      where: { status: 'pending' },
      include: [
        {
          model: Employee,
          as: 'employee',
          where: employeeWhere,
          attributes: ['id', 'name', 'matricula', 'setor', 'funcao', 'UnitId'],
          include: [
            {
              model: Unit,
              as: 'unit',
              attributes: ['id', 'name', 'cnpj', 'isMainUnit'],
              required: false
            }
          ]
        },
        {
          model: TrainingDelivery,
          as: 'trainingDelivery',
          include: [
            {
              model: Training,
              as: 'training',
              attributes: ['id', 'name', 'category', 'normativeReference']
            }
          ]
        }
      ],
      order: [['dueDate', 'ASC'], ['priority', 'DESC']]
    });

    return res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts,
      filters: {
        unitId: unitId || null
      }
    });
  } catch (error) {
    next(error);
  }
};

// Obter alertas críticos para dashboard
exports.getCriticalTrainingAlerts = async (req, res, next) => {
  try {
    const { unitId } = req.query;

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

    // Construir filtros para funcionários
    const employeeWhere = { CompanyId: company.id };
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    const today = new Date();
    const in7Days = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Buscar alertas críticos (próximos 7 dias)
    const alerts = await TrainingAlert.findAll({
      where: {
        status: 'pending',
        dueDate: { [Op.lte]: in7Days }
      },
      include: [
        {
          model: Employee,
          as: 'employee',
          where: employeeWhere,
          attributes: ['id', 'name', 'matricula', 'setor', 'funcao']
        },
        {
          model: TrainingDelivery,
          as: 'trainingDelivery',
          include: [
            {
              model: Training,
              as: 'training',
              attributes: ['id', 'name', 'category', 'normativeReference']
            }
          ]
        }
      ],
      order: [['dueDate', 'ASC']],
      limit: 20
    });

    // Contar por categoria
    const totalOverdue = await TrainingAlert.count({
      include: [{
        model: Employee,
        as: 'employee',
        where: employeeWhere,
        attributes: []
      }],
      where: {
        status: 'pending',
        dueDate: { [Op.lt]: today }
      }
    });

    const totalCritical = await TrainingAlert.count({
      include: [{
        model: Employee,
        as: 'employee',
        where: employeeWhere,
        attributes: []
      }],
      where: {
        status: 'pending',
        priority: 'critical'
      }
    });

    const totalUpcoming = await TrainingAlert.count({
      include: [{
        model: Employee,
        as: 'employee',
        where: employeeWhere,
        attributes: []
      }],
      where: {
        status: 'pending',
        dueDate: {
          [Op.gte]: today,
          [Op.lte]: in7Days
        }
      }
    });

    // Formatar alertas
    const formattedAlerts = alerts.map(alert => ({
      id: alert.id,
      type: 'training', // Identificar como alerta de treinamento
      employeeId: alert.employee.id,
      employeeName: alert.employee.name,
      employeeMatricula: alert.employee.matricula,
      employeeDepartment: alert.employee.setor,
      employeeRole: alert.employee.funcao,
      trainingName: alert.trainingDelivery?.training?.name,
      trainingCategory: alert.trainingDelivery?.training?.category,
      normativeReference: alert.trainingDelivery?.training?.normativeReference,
      dueDate: alert.dueDate,
      message: alert.message,
      priority: alert.priority,
      daysUntilDue: alert.daysUntilDue
    }));

    res.json({
      success: true,
      data: {
        alerts: formattedAlerts,
        totalOverdue,
        totalCritical,
        totalUpcoming
      }
    });

  } catch (error) {
    console.error('Erro ao buscar alertas críticos de treinamento:', error);
    next(error);
  }
};

// Resolver alerta de treinamento
exports.resolveTrainingAlert = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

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

    // Buscar o alerta
    const alert = await TrainingAlert.findByPk(id, {
      include: [
        {
          model: Employee,
          as: 'employee',
          where: { CompanyId: company.id }
        },
        {
          model: TrainingDelivery,
          as: 'trainingDelivery',
          include: [
            {
              model: Training,
              as: 'training'
            }
          ]
        }
      ]
    });

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alerta de treinamento não encontrado'
      });
    }

    if (alert.status === 'resolved') {
      return res.status(400).json({
        success: false,
        message: 'Este alerta já foi resolvido'
      });
    }

    // Capturar dados originais para auditoria
    const originalData = alert.toJSON();

    // Resolver alerta
    await alert.update({
      status: 'resolved',
      resolvedAt: new Date(),
      resolvedBy: req.user.id
    });

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'TRAINING_ALERT_RESOLVE',
      resourceType: 'TRAINING_ALERT',
      resourceId: alert.id,
      resourceName: `Alerta de ${alert.trainingDelivery.training.name} para ${alert.employee.name}`,
      description: `Alerta de treinamento resolvido. Motivo: ${reason || 'Não informado'}`,
      oldValues: originalData,
      newValues: { status: 'resolved', reason },
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Alerta de treinamento resolvido com sucesso'
    });
  } catch (error) {
    next(error);
  }
};

// Gerar alertas automaticamente
exports.generateTrainingAlerts = async (req, res, next) => {
  try {
    // Verificar se o usuário tem permissão (apenas admin/master)
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem gerar alertas'
      });
    }

    // Gerar alertas usando o serviço
    const result = await TrainingAlertService.generateTrainingAlerts();

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'TRAINING_ALERTS_GENERATE',
      resourceType: 'TRAINING_ALERT',
      resourceId: null,
      resourceName: 'Geração de alertas de treinamento',
      description: `Alertas de treinamento gerados: ${result.created} criados, ${result.updated} atualizados, ${result.resolved} resolvidos`,
      newValues: result,
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Alertas de treinamento gerados com sucesso',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// Obter estatísticas de alertas de treinamento
exports.getTrainingAlertStats = async (req, res, next) => {
  try {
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

    // Obter estatísticas usando o serviço
    const stats = await TrainingAlertService.getTrainingAlertStats(company.id);

    return res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    next(error);
  }
};
