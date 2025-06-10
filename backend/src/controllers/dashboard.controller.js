const { Op } = require('sequelize');
const {
  User,
  Company,
  Unit,
  Employee,
  Equipment,
  EquipmentDelivery,
  Alert,
  EmployeeEvent,
  // NOVOS MODELOS PARA TREINAMENTOS
  Training,
  TrainingDelivery,
  TrainingAlert
} = require('../models');

// Obter estatísticas gerais da dashboard
exports.getOverviewStats = async (req, res, next) => {
  try {
    const { unitId } = req.query;
    
    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    // Construir filtro de colaboradores
    const employeeWhere = { CompanyId: company.id };
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    // Buscar estatísticas de colaboradores
    const totalEmployees = await Employee.count({ where: employeeWhere });
    const activeEmployees = await Employee.count({ 
      where: { ...employeeWhere, status: 'ativo' } 
    });
    const awayEmployees = await Employee.count({ 
      where: { ...employeeWhere, status: 'afastado' } 
    });
    const terminatedEmployees = await Employee.count({ 
      where: { ...employeeWhere, status: 'desligado' } 
    });

    // Buscar estatísticas de EPIs
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startOfWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // Construir query para entregas
    const deliveryInclude = [{
      model: Employee,
      where: employeeWhere,
      attributes: []
    }];

    const totalEpis = await EquipmentDelivery.count({
      include: deliveryInclude,
      where: { deliveryType: 'entrega' }
    });

    const deliveriesToday = await EquipmentDelivery.count({
      include: deliveryInclude,
      where: {
        deliveryType: 'entrega',
        createdAt: { [Op.gte]: startOfDay }
      }
    });

    const deliveriesWeek = await EquipmentDelivery.count({
      include: deliveryInclude,
      where: {
        deliveryType: 'entrega',
        createdAt: { [Op.gte]: startOfWeek }
      }
    });

    const deliveriesMonth = await EquipmentDelivery.count({
      include: deliveryInclude,
      where: {
        deliveryType: 'entrega',
        createdAt: { [Op.gte]: startOfMonth }
      }
    });

    // Buscar alertas críticos
    const criticalAlerts = await Alert.count({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: []
      }],
      where: { 
        status: 'pending',
        dueDate: { [Op.lte]: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000) }
      }
    });

    const expiredEpis = await Alert.count({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: []
      }],
      where: { 
        status: 'pending',
        dueDate: { [Op.lt]: today }
      }
    });

    const expiringIn7Days = await Alert.count({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: []
      }],
      where: { 
        status: 'pending',
        dueDate: { 
          [Op.gte]: today,
          [Op.lte]: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
        }
      }
    });

    const expiringIn30Days = await Alert.count({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: []
      }],
      where: { 
        status: 'pending',
        dueDate: { 
          [Op.gte]: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000),
          [Op.lte]: new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
        }
      }
    });

    // Calcular taxa de conformidade
    const employeesWithActiveEpis = await Employee.count({
      where: employeeWhere,
      include: [{
        model: EquipmentDelivery,
        where: {
          deliveryType: 'entrega',
          [Op.or]: [
            { nextReplacement: { [Op.gt]: today } },
            { nextReplacement: null }
          ]
        },
        required: true
      }]
    });

    const complianceRate = totalEmployees > 0
      ? Math.round((employeesWithActiveEpis / totalEmployees) * 100)
      : 0;

    // ESTATÍSTICAS DE TREINAMENTOS
    const totalTrainings = await Training.count({
      where: { CompanyId: company.id, isActive: true }
    });

    const trainingDeliveriesToday = await TrainingDelivery.count({
      include: [{
        model: Employee,
        as: 'employee',
        where: employeeWhere,
        attributes: []
      }],
      where: {
        status: 'ativo',
        createdAt: { [Op.gte]: startOfDay }
      }
    });

    const trainingDeliveriesWeek = await TrainingDelivery.count({
      include: [{
        model: Employee,
        as: 'employee',
        where: employeeWhere,
        attributes: []
      }],
      where: {
        status: 'ativo',
        createdAt: { [Op.gte]: startOfWeek }
      }
    });

    const trainingDeliveriesMonth = await TrainingDelivery.count({
      include: [{
        model: Employee,
        as: 'employee',
        where: employeeWhere,
        attributes: []
      }],
      where: {
        status: 'ativo',
        createdAt: { [Op.gte]: startOfMonth }
      }
    });

    // Alertas de treinamento
    const criticalTrainingAlerts = await TrainingAlert.count({
      include: [{
        model: Employee,
        as: 'employee',
        where: employeeWhere,
        attributes: []
      }],
      where: {
        status: 'pending',
        dueDate: { [Op.lte]: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000) }
      }
    });

    const expiredTrainings = await TrainingAlert.count({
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

    const trainingsExpiringIn7Days = await TrainingAlert.count({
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
          [Op.lte]: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
        }
      }
    });

    const trainingsExpiringIn30Days = await TrainingAlert.count({
      include: [{
        model: Employee,
        as: 'employee',
        where: employeeWhere,
        attributes: []
      }],
      where: {
        status: 'pending',
        dueDate: {
          [Op.gte]: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000),
          [Op.lte]: new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
        }
      }
    });

    res.json({
      success: true,
      data: {
        // Estatísticas de funcionários
        totalEmployees,
        activeEmployees,
        awayEmployees,
        terminatedEmployees,
        complianceRate,
        // Estatísticas de EPIs
        totalEpis,
        deliveriesToday,
        deliveriesWeek,
        deliveriesMonth,
        criticalAlerts,
        expiredEpis,
        expiringIn7Days,
        expiringIn30Days,
        // NOVAS ESTATÍSTICAS DE TREINAMENTOS
        totalTrainings,
        trainingDeliveriesToday,
        trainingDeliveriesWeek,
        trainingDeliveriesMonth,
        criticalTrainingAlerts,
        expiredTrainings,
        trainingsExpiringIn7Days,
        trainingsExpiringIn30Days
      }
    });

  } catch (error) {
    console.error('Erro ao buscar estatísticas gerais:', error);
    next(error);
  }
};

// Obter estatísticas de conformidade
exports.getComplianceStats = async (req, res, next) => {
  try {
    const { unitId, period = 30 } = req.query;
    
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    // Dados simulados para demonstração
    const currentRate = Math.floor(Math.random() * 30) + 70; // 70-100%
    const previousRate = Math.floor(Math.random() * 30) + 70;

    // Gerar dados de tendência simulados
    const generateTrendData = (days) => {
      const data = [];
      for (let i = days; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        data.push({
          label: i === 0 ? 'Hoje' : i <= 7 ? `${i}d` : date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
          value: Math.floor(Math.random() * 20) + 75
        });
      }
      return data;
    };

    const dailyData = period <= 7 ? generateTrendData(7) : [];
    const weeklyData = period <= 30 ? generateTrendData(4).map((item, index) => ({
      ...item,
      label: `Sem ${index + 1}`
    })) : [];
    const monthlyData = period > 30 ? generateTrendData(6).map((item, index) => ({
      ...item,
      label: `Mês ${index + 1}`
    })) : [];

    res.json({
      success: true,
      data: {
        currentRate,
        previousRate,
        trend: currentRate > previousRate ? 'up' : currentRate < previousRate ? 'down' : 'stable',
        dailyData,
        weeklyData,
        monthlyData,
        insights: [
          'Taxa de conformidade mantida acima de 70%',
          'Setor de produção apresenta maior demanda de EPIs',
          'Recomenda-se revisar processo de reposição'
        ]
      }
    });

  } catch (error) {
    console.error('Erro ao buscar estatísticas de conformidade:', error);
    next(error);
  }
};

// Obter análise por setor
exports.getSectorAnalysis = async (req, res, next) => {
  try {
    const { unitId } = req.query;
    
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    // Construir filtro de colaboradores
    const employeeWhere = { CompanyId: company.id };
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    // Buscar setores únicos
    const sectors = await Employee.findAll({
      where: employeeWhere,
      attributes: ['setor'],
      group: ['setor'],
      raw: true
    });

    const sectorAnalysis = [];

    for (const sector of sectors) {
      const sectorEmployees = await Employee.findAll({
        where: { ...employeeWhere, setor: sector.setor }
      });

      const totalEmployees = sectorEmployees.length;
      
      // Calcular conformidade do setor (simulado)
      const complianceRate = Math.floor(Math.random() * 30) + 70;
      const compliantEmployees = Math.floor((complianceRate / 100) * totalEmployees);
      const nonCompliantEmployees = totalEmployees - compliantEmployees;

      sectorAnalysis.push({
        name: sector.setor,
        totalEmployees,
        complianceRate,
        compliantEmployees,
        nonCompliantEmployees,
        totalEpis: Math.floor(Math.random() * 50) + 10,
        criticalAlerts: Math.floor(Math.random() * 5),
        topEpis: [
          { description: 'Capacete de Segurança' },
          { description: 'Luvas de Proteção' },
          { description: 'Óculos de Proteção' }
        ]
      });
    }

    res.json({
      success: true,
      data: {
        sectors: sectorAnalysis,
        totalEmployees: sectorAnalysis.reduce((sum, s) => sum + s.totalEmployees, 0),
        totalSectors: sectorAnalysis.length
      }
    });

  } catch (error) {
    console.error('Erro ao buscar análise por setor:', error);
    next(error);
  }
};

// Obter ranking de EPIs
exports.getEpiRanking = async (req, res, next) => {
  try {
    const { unitId, period = 30 } = req.query;

    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    // Construir query para buscar EPIs mais utilizados
    const employeeWhere = { CompanyId: company.id };
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    const epiRanking = await EquipmentDelivery.findAll({
      include: [
        {
          model: Equipment,
          attributes: ['id', 'ca', 'description', 'protectionType']
        },
        {
          model: Employee,
          where: employeeWhere,
          attributes: []
        }
      ],
      where: {
        deliveryType: 'entrega',
        createdAt: { [Op.gte]: startDate }
      },
      attributes: [
        [require('sequelize').fn('COUNT', require('sequelize').col('EquipmentDelivery.id')), 'totalDeliveries'],
        [require('sequelize').fn('COUNT', require('sequelize').fn('DISTINCT', require('sequelize').col('EmployeeId'))), 'uniqueEmployees'],
        [require('sequelize').fn('MAX', require('sequelize').col('EquipmentDelivery.createdAt')), 'lastDelivery']
      ],
      group: ['Equipment.id', 'Equipment.ca', 'Equipment.description', 'Equipment.protectionType'],
      order: [[require('sequelize').fn('COUNT', require('sequelize').col('EquipmentDelivery.id')), 'DESC']],
      limit: 10,
      raw: true
    });

    const totalEpis = await Equipment.count({
      where: { CompanyId: company.id }
    });

    const totalDeliveries = await EquipmentDelivery.count({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: []
      }],
      where: {
        deliveryType: 'entrega',
        createdAt: { [Op.gte]: startDate }
      }
    });

    // Formatar dados do ranking
    const ranking = epiRanking.map(item => ({
      ca: item['Equipment.ca'],
      description: item['Equipment.description'],
      protectionType: item['Equipment.protectionType'],
      totalDeliveries: parseInt(item.totalDeliveries),
      uniqueEmployees: parseInt(item.uniqueEmployees),
      lastDelivery: item.lastDelivery,
      trend: Math.random() > 0.5 ? 'up' : 'down',
      trendPercentage: Math.floor(Math.random() * 20) + 5
    }));

    res.json({
      success: true,
      data: {
        ranking,
        totalEpis,
        totalDeliveries,
        period: parseInt(period)
      }
    });

  } catch (error) {
    console.error('Erro ao buscar ranking de EPIs:', error);
    next(error);
  }
};

// Obter eventos recentes de colaboradores
exports.getRecentEmployeeEvents = async (req, res, next) => {
  try {
    const { unitId, limit = 10 } = req.query;

    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    // Construir filtro de colaboradores
    const employeeWhere = { CompanyId: company.id };
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    const events = await EmployeeEvent.findAll({
      include: [{
        model: Employee,
        as: 'employee',
        where: employeeWhere,
        attributes: ['id', 'name', 'matricula']
      }],
      order: [['eventDate', 'DESC']],
      limit: parseInt(limit)
    });

    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startOfWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

    const todayEvents = await EmployeeEvent.count({
      include: [{
        model: Employee,
        as: 'employee',
        where: employeeWhere,
        attributes: []
      }],
      where: {
        eventDate: { [Op.gte]: startOfDay }
      }
    });

    const weekEvents = await EmployeeEvent.count({
      include: [{
        model: Employee,
        as: 'employee',
        where: employeeWhere,
        attributes: []
      }],
      where: {
        eventDate: { [Op.gte]: startOfWeek }
      }
    });

    const totalEvents = await EmployeeEvent.count({
      include: [{
        model: Employee,
        as: 'employee',
        where: employeeWhere,
        attributes: []
      }]
    });

    // Formatar eventos
    const formattedEvents = events.map(event => ({
      employeeId: event.employee.id,
      employeeName: event.employee.name,
      employeeMatricula: event.employee.matricula,
      eventType: event.eventType,
      description: event.description,
      reason: event.reason,
      newValue: event.newValue,
      eventDate: event.eventDate,
      createdAt: event.createdAt
    }));

    res.json({
      success: true,
      data: {
        events: formattedEvents,
        totalEvents,
        todayEvents,
        weekEvents
      }
    });

  } catch (error) {
    console.error('Erro ao buscar eventos de colaboradores:', error);
    next(error);
  }
};

// Obter alertas críticos
exports.getCriticalAlerts = async (req, res, next) => {
  try {
    const { unitId } = req.query;

    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    // Construir filtro de colaboradores
    const employeeWhere = { CompanyId: company.id };
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    const today = new Date();
    const in7Days = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Buscar alertas de EPIs
    const epiAlerts = await Alert.findAll({
      where: {
        status: 'pending',
        dueDate: { [Op.lte]: in7Days }
      },
      include: [
        {
          model: Employee,
          where: employeeWhere,
          attributes: ['id', 'name', 'matricula', 'setor', 'funcao']
        },
        {
          model: EquipmentDelivery,
          include: [{
            model: Equipment,
            attributes: ['id', 'ca', 'description']
          }]
        }
      ],
      order: [['dueDate', 'ASC']],
      limit: 10
    });

    // Buscar alertas de treinamentos
    const trainingAlerts = await TrainingAlert.findAll({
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
          include: [{
            model: Training,
            as: 'training',
            attributes: ['id', 'name', 'category', 'normativeReference']
          }]
        }
      ],
      order: [['dueDate', 'ASC']],
      limit: 10
    });

    // Contar alertas de EPIs
    const totalOverdueEpis = await Alert.count({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: []
      }],
      where: {
        status: 'pending',
        dueDate: { [Op.lt]: today }
      }
    });

    const totalCriticalEpis = await Alert.count({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: []
      }],
      where: {
        status: 'pending',
        dueDate: {
          [Op.gte]: today,
          [Op.lte]: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000)
        }
      }
    });

    const totalUpcomingEpis = await Alert.count({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: []
      }],
      where: {
        status: 'pending',
        dueDate: {
          [Op.gt]: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000),
          [Op.lte]: in7Days
        }
      }
    });

    // Contar alertas de treinamentos
    const totalOverdueTrainings = await TrainingAlert.count({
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

    const totalCriticalTrainings = await TrainingAlert.count({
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
          [Op.lte]: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000)
        }
      }
    });

    const totalUpcomingTrainings = await TrainingAlert.count({
      include: [{
        model: Employee,
        as: 'employee',
        where: employeeWhere,
        attributes: []
      }],
      where: {
        status: 'pending',
        dueDate: {
          [Op.gt]: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000),
          [Op.lte]: in7Days
        }
      }
    });

    // Formatar alertas de EPIs
    const formattedEpiAlerts = epiAlerts.map(alert => ({
      id: alert.id,
      alertType: 'epi',
      employeeId: alert.Employee.id,
      employeeName: alert.Employee.name,
      employeeMatricula: alert.Employee.matricula,
      employeeDepartment: alert.Employee.setor,
      employeeRole: alert.Employee.funcao,
      equipmentCA: alert.EquipmentDelivery?.Equipment?.ca,
      equipmentDescription: alert.EquipmentDelivery?.Equipment?.description,
      dueDate: alert.dueDate,
      message: alert.message,
      type: alert.type
    }));

    // Formatar alertas de treinamentos
    const formattedTrainingAlerts = trainingAlerts.map(alert => ({
      id: alert.id,
      alertType: 'training',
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
      type: alert.type,
      priority: alert.priority
    }));

    // Combinar e ordenar todos os alertas por data
    const allAlerts = [...formattedEpiAlerts, ...formattedTrainingAlerts]
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 20);

    // Totais combinados
    const totalOverdue = totalOverdueEpis + totalOverdueTrainings;
    const totalCritical = totalCriticalEpis + totalCriticalTrainings;
    const totalUpcoming = totalUpcomingEpis + totalUpcomingTrainings;

    res.json({
      success: true,
      data: {
        alerts: allAlerts,
        totalOverdue,
        totalCritical,
        totalUpcoming,
        breakdown: {
          epis: {
            overdue: totalOverdueEpis,
            critical: totalCriticalEpis,
            upcoming: totalUpcomingEpis
          },
          trainings: {
            overdue: totalOverdueTrainings,
            critical: totalCriticalTrainings,
            upcoming: totalUpcomingTrainings
          }
        }
      }
    });

  } catch (error) {
    console.error('Erro ao buscar alertas críticos:', error);
    next(error);
  }
};

// Obter KPIs
exports.getKPIs = async (req, res, next) => {
  try {
    const { unitId, period = 30 } = req.query;

    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    // Dados simulados para demonstração
    const kpis = {
      complianceRate: Math.floor(Math.random() * 30) + 70,
      averageReplacementTime: Math.floor(Math.random() * 10) + 3,
      onTimeDeliveryRate: Math.floor(Math.random() * 20) + 80,
      employeesPerTechnician: Math.floor(Math.random() * 50) + 50,
      deliveriesVsPlanned: Math.floor(Math.random() * 20) + 85,
      alertResolutionRate: Math.floor(Math.random() * 25) + 75,
      trends: {
        compliance: ['up', 'down', 'stable'][Math.floor(Math.random() * 3)],
        replacementTime: ['up', 'down', 'stable'][Math.floor(Math.random() * 3)],
        onTimeDelivery: ['up', 'down', 'stable'][Math.floor(Math.random() * 3)],
        alertResolution: ['up', 'down', 'stable'][Math.floor(Math.random() * 3)]
      },
      targets: {
        compliance: 95,
        replacementTime: 7,
        onTimeDelivery: 90,
        alertResolution: 85
      }
    };

    res.json({
      success: true,
      data: kpis
    });

  } catch (error) {
    console.error('Erro ao buscar KPIs:', error);
    next(error);
  }
};

// Obter dados de tendência
exports.getTrendData = async (req, res, next) => {
  try {
    const { unitId, period = 30 } = req.query;

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    // Construir filtro de colaboradores
    const employeeWhere = { CompanyId: company.id };
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    // Calcular datas
    const today = new Date();
    const periodStart = new Date(today.getTime() - period * 24 * 60 * 60 * 1000);
    const previousPeriodStart = new Date(periodStart.getTime() - period * 24 * 60 * 60 * 1000);

    // Buscar entregas do período atual
    const currentDeliveries = await EquipmentDelivery.count({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: []
      }],
      where: {
        deliveryType: 'entrega',
        createdAt: { [Op.between]: [periodStart, today] }
      }
    });

    // Buscar entregas do período anterior
    const previousDeliveries = await EquipmentDelivery.count({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: []
      }],
      where: {
        deliveryType: 'entrega',
        createdAt: { [Op.between]: [previousPeriodStart, periodStart] }
      }
    });

    // Calcular taxa de conformidade atual
    const totalEmployees = await Employee.count({ where: employeeWhere });
    const employeesWithActiveEpis = await Employee.count({
      where: employeeWhere,
      include: [{
        model: EquipmentDelivery,
        where: {
          deliveryType: 'entrega',
          [Op.or]: [
            { nextReplacement: { [Op.gt]: today } },
            { nextReplacement: null }
          ]
        },
        required: true
      }]
    });

    const currentRate = totalEmployees > 0
      ? Math.round((employeesWithActiveEpis / totalEmployees) * 100)
      : 0;

    // Simular taxa anterior (em produção, calcular baseado em dados históricos)
    const previousRate = Math.max(0, currentRate + Math.floor(Math.random() * 20) - 10);

    // Gerar dados simulados para gráficos
    const generateTrendData = (points) => {
      return Array.from({ length: points }, (_, i) => ({
        date: new Date(today.getTime() - (points - i - 1) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        value: Math.floor(Math.random() * 30) + 70,
        deliveries: Math.floor(Math.random() * 20) + 5
      }));
    };

    const dailyData = period <= 7 ? generateTrendData(7) : [];
    const weeklyData = period <= 30 ? generateTrendData(4).map((item, index) => ({
      ...item,
      label: `Sem ${index + 1}`
    })) : [];
    const monthlyData = period > 30 ? generateTrendData(6).map((item, index) => ({
      ...item,
      label: `Mês ${index + 1}`
    })) : [];

    res.json({
      success: true,
      data: {
        currentRate,
        previousRate,
        trend: currentRate > previousRate ? 'up' : currentRate < previousRate ? 'down' : 'stable',
        dailyData,
        weeklyData,
        monthlyData,
        insights: [
          'Taxa de conformidade mantida acima de 70%',
          'Setor de produção apresenta maior demanda de EPIs',
          'Recomenda-se revisar processo de reposição'
        ]
      }
    });

  } catch (error) {
    console.error('Erro ao buscar dados de tendência:', error);
    next(error);
  }
};

// Obter próximos vencimentos
exports.getUpcomingExpirations = async (req, res, next) => {
  try {
    const { unitId, days = 30 } = req.query;

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    // Construir filtro de colaboradores
    const employeeWhere = { CompanyId: company.id };
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    const today = new Date();
    const futureDate = new Date(today.getTime() + parseInt(days) * 24 * 60 * 60 * 1000);

    // Buscar EPIs que vencerão
    const upcomingEpiExpirations = await EquipmentDelivery.findAll({
      include: [
        {
          model: Employee,
          where: employeeWhere,
          attributes: ['id', 'name', 'matricula', 'setor', 'funcao']
        },
        {
          model: Equipment,
          attributes: ['id', 'ca', 'description', 'protectionType']
        }
      ],
      where: {
        deliveryType: 'entrega',
        nextReplacement: {
          [Op.between]: [today, futureDate]
        }
      },
      order: [['nextReplacement', 'ASC']],
      limit: 50
    });

    // Buscar treinamentos que vencerão
    const upcomingTrainingExpirations = await TrainingDelivery.findAll({
      include: [
        {
          model: Employee,
          as: 'employee',
          where: employeeWhere,
          attributes: ['id', 'name', 'matricula', 'setor', 'funcao']
        },
        {
          model: Training,
          as: 'training',
          attributes: ['id', 'name', 'category', 'normativeReference', 'validityPeriod']
        }
      ],
      where: {
        status: 'ativo',
        expirationDate: {
          [Op.between]: [today, futureDate]
        }
      },
      order: [['expirationDate', 'ASC']],
      limit: 50
    });

    // Formatar dados de EPIs
    const formattedEpiExpirations = upcomingEpiExpirations.map(delivery => ({
      id: delivery.id,
      type: 'epi',
      employee: {
        id: delivery.Employee.id,
        name: delivery.Employee.name,
        matricula: delivery.Employee.matricula,
        setor: delivery.Employee.setor,
        funcao: delivery.Employee.funcao
      },
      item: {
        id: delivery.Equipment.id,
        name: delivery.Equipment.description,
        ca: delivery.Equipment.ca,
        type: delivery.Equipment.protectionType
      },
      expirationDate: delivery.nextReplacement,
      daysUntilExpiration: Math.ceil((new Date(delivery.nextReplacement) - today) / (1000 * 60 * 60 * 24)),
      priority: Math.ceil((new Date(delivery.nextReplacement) - today) / (1000 * 60 * 60 * 24)) <= 7 ? 'high' : 'medium'
    }));

    // Formatar dados de treinamentos
    const formattedTrainingExpirations = upcomingTrainingExpirations.map(delivery => ({
      id: delivery.id,
      type: 'training',
      employee: {
        id: delivery.employee.id,
        name: delivery.employee.name,
        matricula: delivery.employee.matricula,
        setor: delivery.employee.setor,
        funcao: delivery.employee.funcao
      },
      item: {
        id: delivery.training.id,
        name: delivery.training.name,
        category: delivery.training.category,
        normativeReference: delivery.training.normativeReference
      },
      expirationDate: delivery.expirationDate,
      daysUntilExpiration: Math.ceil((new Date(delivery.expirationDate) - today) / (1000 * 60 * 60 * 24)),
      priority: Math.ceil((new Date(delivery.expirationDate) - today) / (1000 * 60 * 60 * 24)) <= 7 ? 'high' : 'medium'
    }));

    // Combinar e ordenar por data de vencimento
    const allExpirations = [...formattedEpiExpirations, ...formattedTrainingExpirations]
      .sort((a, b) => new Date(a.expirationDate) - new Date(b.expirationDate));

    // Estatísticas
    const totalExpirations = allExpirations.length;
    const highPriorityCount = allExpirations.filter(exp => exp.priority === 'high').length;
    const epiCount = formattedEpiExpirations.length;
    const trainingCount = formattedTrainingExpirations.length;

    res.json({
      success: true,
      data: {
        expirations: allExpirations,
        statistics: {
          total: totalExpirations,
          highPriority: highPriorityCount,
          epis: epiCount,
          trainings: trainingCount
        }
      }
    });

  } catch (error) {
    console.error('Erro ao buscar próximos vencimentos:', error);
    next(error);
  }
};
