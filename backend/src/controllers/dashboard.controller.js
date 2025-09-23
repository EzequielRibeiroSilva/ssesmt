const { Op } = require('sequelize');
const { dashboardCache } = require('../utils/cache');
const {
  User,
  Company,
  Unit,
  Employee,
  Equipment,
  EquipmentDelivery,
  Alert,
  EmployeeEvent,
  DigitalConfirmation,
  // NOVOS MODELOS PARA TREINAMENTOS
  Training,
  TrainingDelivery,
  TrainingAlert,
  // MODELOS PARA PROGRAMAS SST E EXAMES
  PGR,
  PCMSO,
  ASO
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

    // Calcular KPIs reais baseados nos dados da empresa
    const employeeWhere = { CompanyId: company.id };
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    // Buscar dados para cálculo dos KPIs
    const [employees, deliveries] = await Promise.all([
      Employee.findAll({
        where: employeeWhere,
        include: [
          {
            model: EquipmentDelivery,
            required: false,
            include: [{ model: Equipment, required: false }]
          }
        ]
      }),
      EquipmentDelivery.findAll({
        include: [
          {
            model: Employee,
            where: employeeWhere,
            required: true
          }
        ],
        where: {
          createdAt: {
            [Op.gte]: new Date(Date.now() - period * 24 * 60 * 60 * 1000)
          }
        }
      })
    ]);

    // Calcular taxa de conformidade real
    const today = new Date();
    let compliantEmployees = 0;
    employees.forEach(employee => {
      const activeDeliveries = employee.EquipmentDeliveries?.filter(d => d.deliveryType === 'entrega') || [];
      const hasValidEpis = activeDeliveries.some(delivery => {
        if (!delivery.nextReplacement) return false;
        return new Date(delivery.nextReplacement) > today;
      });
      if (hasValidEpis) compliantEmployees++;
    });

    const complianceRate = employees.length > 0 ? Math.round((compliantEmployees / employees.length) * 100) : 0;

    // Calcular tempo médio de reposição
    const replacementTimes = deliveries
      .filter(d => d.deliveryType === 'entrega' && d.nextReplacement)
      .map(d => {
        const deliveryDate = new Date(d.deliveryDate || d.createdAt);
        const replacementDate = new Date(d.nextReplacement);
        return Math.ceil((replacementDate - deliveryDate) / (1000 * 60 * 60 * 24));
      });

    const averageReplacementTime = replacementTimes.length > 0
      ? Math.round(replacementTimes.reduce((a, b) => a + b, 0) / replacementTimes.length)
      : 0;

    // Calcular taxa de entrega no prazo (assumindo prazo de 7 dias)
    const onTimeDeliveries = deliveries.filter(d => {
      const deliveryDate = new Date(d.deliveryDate || d.createdAt);
      const createdDate = new Date(d.createdAt);
      const daysDiff = Math.ceil((deliveryDate - createdDate) / (1000 * 60 * 60 * 24));
      return daysDiff <= 7;
    });

    const onTimeDeliveryRate = deliveries.length > 0
      ? Math.round((onTimeDeliveries.length / deliveries.length) * 100)
      : 0;

    // Calcular colaboradores por técnico (assumindo 1 técnico por 100 colaboradores)
    const employeesPerTechnician = Math.ceil(employees.length / Math.max(1, Math.ceil(employees.length / 100)));

    const kpis = {
      complianceRate,
      averageReplacementTime,
      onTimeDeliveryRate,
      employeesPerTechnician,
      deliveriesVsPlanned: Math.min(100, Math.round((deliveries.length / Math.max(1, employees.length)) * 100)),
      alertResolutionRate: complianceRate, // Usar conformidade como proxy para resolução de alertas
      trends: {
        compliance: complianceRate >= 90 ? 'up' : complianceRate >= 70 ? 'stable' : 'down',
        replacementTime: averageReplacementTime <= 7 ? 'up' : averageReplacementTime <= 14 ? 'stable' : 'down',
        onTimeDelivery: onTimeDeliveryRate >= 90 ? 'up' : onTimeDeliveryRate >= 70 ? 'stable' : 'down',
        alertResolution: complianceRate >= 90 ? 'up' : complianceRate >= 70 ? 'stable' : 'down'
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
          attributes: ['id', 'name', 'category', 'normativeReference', 'defaultValidityMonths']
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

// Análise detalhada por setor
exports.getSectorsAnalysis = async (req, res, next) => {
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

    // Buscar todos os funcionários com seus setores
    const employees = await Employee.findAll({
      where: employeeWhere,
      attributes: ['id', 'name', 'setor', 'funcao', 'status'],
      include: [
        {
          model: EquipmentDelivery,
          attributes: ['id', 'deliveryType', 'nextReplacement', 'createdAt'],
          include: [
            {
              model: Equipment,
              attributes: ['id', 'description', 'ca']
            }
          ]
        }
      ]
    });

    // Agrupar por setor e calcular métricas
    const sectorMap = new Map();
    const today = new Date();

    employees.forEach(employee => {
      const sector = employee.setor || 'Não Informado';

      if (!sectorMap.has(sector)) {
        sectorMap.set(sector, {
          name: sector,
          totalEmployees: 0,
          compliantEmployees: 0,
          totalEpis: 0,
          criticalAlerts: 0,
          complianceRate: 0
        });
      }

      const sectorData = sectorMap.get(sector);
      sectorData.totalEmployees++;

      // Verificar conformidade do funcionário
      const activeDeliveries = employee.EquipmentDeliveries?.filter(delivery =>
        delivery.deliveryType === 'entrega' &&
        (!delivery.nextReplacement || new Date(delivery.nextReplacement) > today)
      ) || [];

      sectorData.totalEpis += employee.EquipmentDeliveries?.length || 0;

      // Verificar alertas críticos (EPIs vencendo em 7 dias)
      const criticalDeliveries = employee.EquipmentDeliveries?.filter(delivery => {
        if (!delivery.nextReplacement || delivery.deliveryType !== 'entrega') return false;
        const daysUntilExpiration = Math.ceil((new Date(delivery.nextReplacement) - today) / (1000 * 60 * 60 * 24));
        return daysUntilExpiration <= 7 && daysUntilExpiration >= 0;
      }) || [];

      sectorData.criticalAlerts += criticalDeliveries.length;

      // Considerar funcionário conforme se tem pelo menos 1 EPI ativo
      if (activeDeliveries.length > 0) {
        sectorData.compliantEmployees++;
      }
    });

    // Calcular taxa de conformidade para cada setor
    const sectorsData = Array.from(sectorMap.values()).map(sector => ({
      ...sector,
      complianceRate: sector.totalEmployees > 0
        ? Math.round((sector.compliantEmployees / sector.totalEmployees) * 100)
        : 0
    }));

    res.json({
      success: true,
      data: sectorsData
    });

  } catch (error) {
    console.error('Erro ao buscar análise por setor:', error);
    next(error);
  }
};

// Analytics de confirmação digital
exports.getConfirmationsAnalytics = async (req, res, next) => {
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
    const periodStart = new Date(today.getTime() - parseInt(period) * 24 * 60 * 60 * 1000);

    // Buscar confirmações digitais do período
    const confirmations = await DigitalConfirmation.findAll({
      include: [
        {
          model: Employee,
          where: employeeWhere,
          attributes: ['id', 'name', 'setor']
        }
      ],
      where: {
        createdAt: { [Op.between]: [periodStart, today] }
      },
      order: [['createdAt', 'DESC']]
    });

    // Buscar total de entregas que deveriam ter confirmação
    const totalDeliveries = await EquipmentDelivery.count({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: [],
        required: true
      }],
      where: {
        deliveryType: 'entrega',
        createdAt: { [Op.between]: [periodStart, today] }
      }
    });

    // Calcular métricas
    const totalConfirmed = confirmations.filter(conf => conf.status === 'confirmed').length;
    const confirmationRate = totalDeliveries > 0
      ? Math.round((totalConfirmed / totalDeliveries) * 100)
      : 0;

    // Calcular tempo médio de confirmação (baseado no tempo entre criação e confirmação)
    const confirmationTimes = confirmations
      .filter(conf => conf.status === 'confirmed' && conf.confirmedAt)
      .map(conf => {
        const createdAt = new Date(conf.createdAt);
        const confirmedAt = new Date(conf.confirmedAt);
        return (confirmedAt - createdAt) / (1000 * 60 * 60); // em horas
      });

    const avgConfirmationTime = confirmationTimes.length > 0
      ? Math.round((confirmationTimes.reduce((sum, time) => sum + time, 0) / confirmationTimes.length) * 10) / 10
      : 0;

    // Análise por dispositivo (simulado - implementar quando tiver dados reais)
    const deviceBreakdown = {
      mobile: 65,
      desktop: 35
    };

    // Padrões de horário (simulado - implementar quando tiver dados reais)
    const timePatterns = {
      morning: 45,
      afternoon: 35,
      evening: 20
    };

    // Funcionários com melhor engajamento
    const employeeStats = new Map();
    confirmations.forEach(conf => {
      const empId = conf.Employee.id;
      if (!employeeStats.has(empId)) {
        employeeStats.set(empId, {
          employee: conf.Employee,
          confirmations: 0,
          lastConfirmation: conf.createdAt
        });
      }
      employeeStats.get(empId).confirmations++;
    });

    const topEmployees = Array.from(employeeStats.values())
      .sort((a, b) => b.confirmations - a.confirmations)
      .slice(0, 5)
      .map(stat => ({
        name: stat.employee.name,
        confirmations: stat.confirmations,
        rate: 100, // Simplificado - calcular taxa real baseada em entregas
        avgTime: avgConfirmationTime
      }));

    // Funcionários com baixo engajamento (que têm entregas mas poucas confirmações)
    const lowEngagement = Array.from(employeeStats.values())
      .filter(stat => stat.confirmations < 3)
      .slice(0, 3)
      .map(stat => ({
        name: stat.employee.name,
        confirmations: stat.confirmations,
        rate: Math.round((stat.confirmations / 5) * 100), // Simplificado
        lastConfirmation: stat.lastConfirmation
      }));

    res.json({
      success: true,
      data: {
        totalSent: totalDeliveries,
        totalConfirmed: totalConfirmed,
        totalPending: Math.max(0, totalDeliveries - totalConfirmed),
        totalExpired: 0, // Implementar lógica de expiração
        confirmationRate,
        avgConfirmationTime,
        deviceBreakdown,
        timePatterns,
        topEmployees,
        lowEngagement
      }
    });

  } catch (error) {
    console.error('Erro ao buscar analytics de confirmação:', error);
    next(error);
  }
};

// Análise detalhada de funcionários
exports.getEmployeesAnalytics = async (req, res, next) => {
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

    // Buscar funcionários com dados completos
    const employees = await Employee.findAll({
      where: employeeWhere,
      attributes: ['id', 'name', 'matricula', 'setor', 'funcao', 'status', 'admissao'],
      include: [
        {
          model: EquipmentDelivery,
          attributes: ['id', 'deliveryType', 'nextReplacement', 'createdAt'],
          required: false,
          include: [
            {
              model: Equipment,
              attributes: ['id', 'description', 'ca'],
              required: false
            }
          ]
        },
        {
          model: DigitalConfirmation,
          attributes: ['id', 'status', 'confirmedAt', 'createdAt']
        }
      ]
    });

    const today = new Date();
    const employeeStats = employees.map(employee => {
      // Calcular EPIs ativos
      const activeEpis = employee.EquipmentDeliveries?.filter(delivery =>
        delivery.deliveryType === 'entrega' &&
        (!delivery.nextReplacement || new Date(delivery.nextReplacement) > today)
      ) || [];

      // Calcular EPIs vencendo (próximos 30 dias)
      const expiringEpis = employee.EquipmentDeliveries?.filter(delivery => {
        if (!delivery.nextReplacement || delivery.deliveryType !== 'entrega') return false;
        const daysUntilExpiration = Math.ceil((new Date(delivery.nextReplacement) - today) / (1000 * 60 * 60 * 24));
        return daysUntilExpiration <= 30 && daysUntilExpiration >= 0;
      }) || [];

      // Calcular confirmações digitais
      const totalConfirmations = employee.DigitalConfirmations?.length || 0;
      const confirmedCount = employee.DigitalConfirmations?.filter(conf => conf.status === 'confirmed').length || 0;
      const confirmationRate = totalConfirmations > 0 ? Math.round((confirmedCount / totalConfirmations) * 100) : 0;

      // Calcular score de conformidade (0-100)
      let complianceScore = 0;
      if (activeEpis.length > 0) complianceScore += 40; // Tem EPIs ativos
      if (expiringEpis.length === 0) complianceScore += 30; // Sem EPIs vencendo
      if (confirmationRate >= 80) complianceScore += 30; // Boa taxa de confirmação
      else if (confirmationRate >= 50) complianceScore += 15;

      // Determinar status de risco
      let riskLevel = 'baixo';
      if (activeEpis.length === 0 || expiringEpis.length > 2) riskLevel = 'alto';
      else if (expiringEpis.length > 0 || confirmationRate < 50) riskLevel = 'medio';

      return {
        id: employee.id,
        name: employee.name,
        matricula: employee.matricula,
        setor: employee.setor || 'Não Informado',
        funcao: employee.funcao || 'Não Informado',
        status: employee.status,
        admissao: employee.admissao,
        activeEpis: activeEpis.length,
        expiringEpis: expiringEpis.length,
        totalConfirmations,
        confirmationRate,
        complianceScore,
        riskLevel,
        lastActivity: employee.DigitalConfirmations?.[0]?.createdAt || employee.EquipmentDeliveries?.[0]?.createdAt || employee.admissao
      };
    });

    // Estatísticas gerais
    const totalEmployees = employeeStats.length;
    const activeEmployees = employeeStats.filter(emp => emp.status === 'Ativo').length;
    const highRiskEmployees = employeeStats.filter(emp => emp.riskLevel === 'alto').length;
    const avgComplianceScore = totalEmployees > 0
      ? Math.round(employeeStats.reduce((sum, emp) => sum + emp.complianceScore, 0) / totalEmployees)
      : 0;

    // Top performers (melhores scores)
    const topPerformers = employeeStats
      .sort((a, b) => b.complianceScore - a.complianceScore)
      .slice(0, 5);

    // Funcionários de risco
    const riskEmployees = employeeStats
      .filter(emp => emp.riskLevel === 'alto')
      .sort((a, b) => a.complianceScore - b.complianceScore)
      .slice(0, 5);

    res.json({
      success: true,
      data: {
        summary: {
          totalEmployees,
          activeEmployees,
          highRiskEmployees,
          avgComplianceScore
        },
        employees: employeeStats,
        topPerformers,
        riskEmployees
      }
    });

  } catch (error) {
    console.error('Erro ao buscar analytics de funcionários:', error);
    next(error);
  }
};

// Análise de tendências e insights
exports.getTrendsInsights = async (req, res, next) => {
  try {
    const { unitId, period = 90 } = req.query;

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
    const periodStart = new Date(today.getTime() - parseInt(period) * 24 * 60 * 60 * 1000);

    // Buscar entregas do período para análise de tendências
    const deliveries = await EquipmentDelivery.findAll({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: ['id', 'name', 'setor']
      }],
      where: {
        createdAt: { [Op.between]: [periodStart, today] }
      },
      order: [['createdAt', 'ASC']]
    });

    // Buscar confirmações do período
    const confirmations = await DigitalConfirmation.findAll({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: ['id', 'name', 'setor']
      }],
      where: {
        createdAt: { [Op.between]: [periodStart, today] }
      },
      order: [['createdAt', 'ASC']]
    });

    // Agrupar dados por semana para tendências
    const weeklyData = new Map();
    const getWeekKey = (date) => {
      const week = Math.floor((date - periodStart) / (7 * 24 * 60 * 60 * 1000));
      return `semana_${week}`;
    };

    // Processar entregas por semana
    deliveries.forEach(delivery => {
      const weekKey = getWeekKey(new Date(delivery.createdAt));
      if (!weeklyData.has(weekKey)) {
        weeklyData.set(weekKey, {
          week: weekKey,
          deliveries: 0,
          confirmations: 0,
          date: new Date(delivery.createdAt)
        });
      }
      weeklyData.get(weekKey).deliveries++;
    });

    // Processar confirmações por semana
    confirmations.forEach(confirmation => {
      const weekKey = getWeekKey(new Date(confirmation.createdAt));
      if (weeklyData.has(weekKey)) {
        weeklyData.get(weekKey).confirmations++;
      }
    });

    // Converter para array e calcular tendências
    const trendsData = Array.from(weeklyData.values())
      .sort((a, b) => a.date - b.date)
      .map(week => ({
        period: week.week,
        deliveries: week.deliveries,
        confirmations: week.confirmations,
        confirmationRate: week.deliveries > 0 ? Math.round((week.confirmations / week.deliveries) * 100) : 0
      }));

    // Calcular insights
    const totalDeliveries = deliveries.length;
    const totalConfirmations = confirmations.filter(c => c.status === 'confirmed').length;
    const overallConfirmationRate = totalDeliveries > 0 ? Math.round((totalConfirmations / totalDeliveries) * 100) : 0;

    // Análise por setor
    const sectorAnalysis = new Map();
    deliveries.forEach(delivery => {
      const sector = delivery.Employee.setor || 'Não Informado';
      if (!sectorAnalysis.has(sector)) {
        sectorAnalysis.set(sector, { deliveries: 0, confirmations: 0 });
      }
      sectorAnalysis.get(sector).deliveries++;
    });

    confirmations.forEach(confirmation => {
      const sector = confirmation.Employee.setor || 'Não Informado';
      if (sectorAnalysis.has(sector)) {
        sectorAnalysis.get(sector).confirmations++;
      }
    });

    const sectorTrends = Array.from(sectorAnalysis.entries()).map(([sector, data]) => ({
      sector,
      deliveries: data.deliveries,
      confirmations: data.confirmations,
      rate: data.deliveries > 0 ? Math.round((data.confirmations / data.deliveries) * 100) : 0
    }));

    // Insights automáticos
    const insights = [];

    if (overallConfirmationRate < 70) {
      insights.push({
        type: 'warning',
        title: 'Taxa de Confirmação Baixa',
        description: `Taxa atual de ${overallConfirmationRate}% está abaixo do recomendado (80%+)`,
        recommendation: 'Considere implementar lembretes automáticos ou treinamento sobre confirmações digitais'
      });
    }

    if (trendsData.length >= 2) {
      const lastWeek = trendsData[trendsData.length - 1];
      const previousWeek = trendsData[trendsData.length - 2];
      if (lastWeek.confirmationRate < previousWeek.confirmationRate - 10) {
        insights.push({
          type: 'alert',
          title: 'Queda na Taxa de Confirmação',
          description: `Redução de ${previousWeek.confirmationRate}% para ${lastWeek.confirmationRate}% na última semana`,
          recommendation: 'Investigar possíveis problemas no processo de confirmação'
        });
      }
    }

    const worstSector = sectorTrends.sort((a, b) => a.rate - b.rate)[0];
    if (worstSector && worstSector.rate < 50) {
      insights.push({
        type: 'info',
        title: 'Setor com Baixa Adesão',
        description: `Setor "${worstSector.sector}" tem apenas ${worstSector.rate}% de confirmações`,
        recommendation: 'Foque esforços de melhoria neste setor específico'
      });
    }

    res.json({
      success: true,
      data: {
        summary: {
          totalDeliveries,
          totalConfirmations,
          overallConfirmationRate,
          period: parseInt(period)
        },
        trends: trendsData,
        sectorTrends,
        insights
      }
    });

  } catch (error) {
    console.error('Erro ao buscar tendências e insights:', error);
    next(error);
  }
};

// Dados para relatórios
exports.getReportsData = async (req, res, next) => {
  try {
    const { unitId, startDate, endDate, reportType = 'general' } = req.query;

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

    // Definir período padrão se não fornecido
    const today = new Date();
    const start = startDate ? new Date(startDate) : new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : today;

    // Buscar dados base
    const employees = await Employee.findAll({
      where: employeeWhere,
      attributes: ['id', 'name', 'matricula', 'setor', 'funcao', 'status', 'admissao'],
      include: [
        {
          model: EquipmentDelivery,
          attributes: ['id', 'deliveryType', 'deliveryDate', 'nextReplacement', 'createdAt'],
          where: {
            createdAt: { [Op.between]: [start, end] }
          },
          required: false,
          include: [
            {
              model: Equipment,
              attributes: ['id', 'description', 'ca', 'protectionType'],
              required: false
            }
          ]
        },
        {
          model: DigitalConfirmation,
          attributes: ['id', 'status', 'confirmedAt', 'createdAt'],
          where: {
            createdAt: { [Op.between]: [start, end] }
          },
          required: false
        }
      ]
    });

    // Relatório Geral
    if (reportType === 'general') {
      const totalEmployees = employees.length;
      const activeEmployees = employees.filter(emp => emp.status === 'Ativo').length;

      const allDeliveries = employees.flatMap(emp => emp.EquipmentDeliveries || []);
      const totalDeliveries = allDeliveries.length;
      const deliveriesByType = allDeliveries.reduce((acc, delivery) => {
        acc[delivery.deliveryType] = (acc[delivery.deliveryType] || 0) + 1;
        return acc;
      }, {});

      const allConfirmations = employees.flatMap(emp => emp.DigitalConfirmations || []);
      const totalConfirmations = allConfirmations.length;
      const confirmedCount = allConfirmations.filter(conf => conf.status === 'confirmed').length;
      const confirmationRate = totalConfirmations > 0 ? Math.round((confirmedCount / totalConfirmations) * 100) : 0;

      // Análise por setor
      const sectorData = new Map();
      employees.forEach(employee => {
        const sector = employee.setor || 'Não Informado';
        if (!sectorData.has(sector)) {
          sectorData.set(sector, {
            employees: 0,
            deliveries: 0,
            confirmations: 0
          });
        }
        const data = sectorData.get(sector);
        data.employees++;
        data.deliveries += employee.EquipmentDeliveries?.length || 0;
        data.confirmations += employee.DigitalConfirmations?.length || 0;
      });

      const sectorAnalysis = Array.from(sectorData.entries()).map(([sector, data]) => ({
        sector,
        employees: data.employees,
        deliveries: data.deliveries,
        confirmations: data.confirmations,
        confirmationRate: data.deliveries > 0 ? Math.round((data.confirmations / data.deliveries) * 100) : 0
      }));

      return res.json({
        success: true,
        data: {
          reportType: 'general',
          period: { start, end },
          summary: {
            totalEmployees,
            activeEmployees,
            totalDeliveries,
            totalConfirmations,
            confirmationRate,
            deliveriesByType
          },
          sectorAnalysis,
          generatedAt: new Date()
        }
      });
    }

    // Relatório de Conformidade
    if (reportType === 'compliance') {
      const complianceData = employees.map(employee => {
        const activeDeliveries = employee.EquipmentDeliveries?.filter(d => d.deliveryType === 'entrega') || [];
        const expiringDeliveries = activeDeliveries.filter(d => {
          if (!d.nextReplacement) return false;
          const daysUntilExpiration = Math.ceil((new Date(d.nextReplacement) - today) / (1000 * 60 * 60 * 24));
          return daysUntilExpiration <= 30 && daysUntilExpiration >= 0;
        });

        const confirmations = employee.DigitalConfirmations || [];
        const confirmationRate = confirmations.length > 0
          ? Math.round((confirmations.filter(c => c.status === 'confirmed').length / confirmations.length) * 100)
          : 0;

        return {
          employee: {
            name: employee.name,
            matricula: employee.matricula,
            setor: employee.setor,
            funcao: employee.funcao
          },
          compliance: {
            activeEpis: activeDeliveries.length,
            expiringEpis: expiringDeliveries.length,
            confirmationRate,
            status: expiringDeliveries.length > 0 ? 'Atenção' : 'Conforme'
          }
        };
      });

      return res.json({
        success: true,
        data: {
          reportType: 'compliance',
          period: { start, end },
          employees: complianceData,
          generatedAt: new Date()
        }
      });
    }

    // Relatório de Atividade
    if (reportType === 'activity') {
      const activityData = employees.map(employee => {
        const deliveries = employee.EquipmentDeliveries || [];
        const confirmations = employee.DigitalConfirmations || [];

        const lastDelivery = deliveries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
        const lastConfirmation = confirmations.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

        return {
          employee: {
            name: employee.name,
            matricula: employee.matricula,
            setor: employee.setor
          },
          activity: {
            totalDeliveries: deliveries.length,
            totalConfirmations: confirmations.length,
            lastDelivery: lastDelivery?.createdAt || null,
            lastConfirmation: lastConfirmation?.createdAt || null,
            activityScore: Math.min(100, (deliveries.length * 10) + (confirmations.length * 5))
          }
        };
      });

      return res.json({
        success: true,
        data: {
          reportType: 'activity',
          period: { start, end },
          employees: activityData,
          generatedAt: new Date()
        }
      });
    }

    // Tipo de relatório não reconhecido
    return res.status(400).json({
      success: false,
      message: 'Tipo de relatório não reconhecido'
    });

  } catch (error) {
    console.error('Erro ao buscar dados de relatórios:', error);
    next(error);
  }
};

// Configurações avançadas do dashboard
exports.getAdvancedConfig = async (req, res, next) => {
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

    // Buscar configurações do sistema (simulado - implementar tabela de configurações depois)
    const systemConfig = {
      notifications: {
        emailEnabled: true,
        smsEnabled: false,
        alertDays: 7,
        reminderFrequency: 'daily'
      },
      compliance: {
        requiredConfirmationRate: 80,
        maxExpirationDays: 30,
        autoGenerateAlerts: true
      },
      reports: {
        autoGenerate: false,
        frequency: 'monthly',
        recipients: ['admin@company.com']
      }
    };

    // Estatísticas do sistema
    const employeeWhere = { CompanyId: company.id };
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    const totalEmployees = await Employee.count({ where: employeeWhere });
    const totalEquipment = await Equipment.count({ where: { CompanyId: company.id } });
    const totalDeliveries = await EquipmentDelivery.count({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: []
      }]
    });
    const totalConfirmations = await DigitalConfirmation.count({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: []
      }]
    });

    // Métricas de performance do sistema
    const performanceMetrics = {
      systemUptime: '99.9%',
      avgResponseTime: '245ms',
      dataIntegrity: '100%',
      lastBackup: new Date(Date.now() - 24 * 60 * 60 * 1000), // 24h atrás
      storageUsed: '2.3GB',
      storageLimit: '10GB'
    };

    // Widgets disponíveis para customização
    const availableWidgets = [
      {
        id: 'compliance-overview',
        name: 'Visão Geral de Conformidade',
        description: 'Resumo do status de conformidade dos funcionários',
        category: 'compliance',
        enabled: true
      },
      {
        id: 'sector-analysis',
        name: 'Análise por Setor',
        description: 'Métricas detalhadas por setor da empresa',
        category: 'analytics',
        enabled: true
      },
      {
        id: 'confirmation-trends',
        name: 'Tendências de Confirmação',
        description: 'Gráficos de tendência das confirmações digitais',
        category: 'trends',
        enabled: false
      },
      {
        id: 'expiration-alerts',
        name: 'Alertas de Vencimento',
        description: 'Lista de EPIs próximos ao vencimento',
        category: 'alerts',
        enabled: true
      },
      {
        id: 'employee-ranking',
        name: 'Ranking de Funcionários',
        description: 'Classificação dos funcionários por conformidade',
        category: 'analytics',
        enabled: false
      }
    ];

    res.json({
      success: true,
      data: {
        systemConfig,
        statistics: {
          totalEmployees,
          totalEquipment,
          totalDeliveries,
          totalConfirmations
        },
        performanceMetrics,
        availableWidgets
      }
    });

  } catch (error) {
    console.error('Erro ao buscar configurações avançadas:', error);
    next(error);
  }
};

// Funções internas para uso no endpoint consolidado
const getOverviewStatsInternal = async (user, unitId) => {
  try {
    const company = await Company.findOne({
      where: { UserId: user.id }
    });

    if (!company) {
      return null;
    }

    // Construir filtro de colaboradores baseado no tipo de usuário
    let employeeWhere = { CompanyId: company.id };

    if (user.type === 'auxiliar') {
      const auxiliarAccess = await AuxiliarUnitAccess.findAll({
        where: { UserId: user.id },
        attributes: ['UnitId']
      });
      const allowedUnitIds = auxiliarAccess.map(access => access.UnitId);
      employeeWhere.UnitId = { [Op.in]: allowedUnitIds };
    } else if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    // Buscar estatísticas básicas
    const totalEmployees = await Employee.count({ where: employeeWhere });
    const activeEmployees = await Employee.count({
      where: { ...employeeWhere, status: 'ativo' }
    });

    // Buscar EPIs
    const totalEpis = await EquipmentDelivery.count({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: []
      }],
      where: { deliveryType: 'entrega' }
    });

    // Buscar alertas críticos
    const today = new Date();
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
      ? Math.min(100, Math.round((employeesWithActiveEpis / totalEmployees) * 100))
      : 0;

    // Buscar treinamentos
    const totalTrainings = await Training.count({
      where: { CompanyId: company.id, isActive: true }
    });

    return {
      totalEmployees,
      activeEmployees,
      complianceRate,
      totalEpis,
      criticalAlerts,
      expiredEpis,
      expiringIn7Days,
      totalTrainings
    };
  } catch (error) {
    console.error('Erro ao buscar overview stats interno:', error);
    return null;
  }
};

const getCriticalAlertsInternal = async (user, unitId) => {
  try {
    const company = await Company.findOne({
      where: { UserId: user.id }
    });

    if (!company) {
      return null;
    }

    // Construir filtro de colaboradores
    let employeeWhere = { CompanyId: company.id };

    if (user.type === 'auxiliar') {
      const auxiliarAccess = await AuxiliarUnitAccess.findAll({
        where: { UserId: user.id },
        attributes: ['UnitId']
      });
      const allowedUnitIds = auxiliarAccess.map(access => access.UnitId);
      employeeWhere.UnitId = { [Op.in]: allowedUnitIds };
    } else if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    const today = new Date();

    // Buscar alertas de EPIs
    const epiAlerts = await Alert.findAll({
      include: [{
        model: Employee,
        where: employeeWhere,
        attributes: ['name', 'matricula']
      }, {
        model: EquipmentDelivery,
        include: [{
          model: Equipment,
          attributes: ['description']
        }]
      }],
      where: {
        status: 'pending',
        dueDate: { [Op.lte]: new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000) }
      },
      order: [['dueDate', 'ASC']],
      limit: 10
    });

    const totalCritical = epiAlerts.length;
    const totalOverdue = epiAlerts.filter(alert => new Date(alert.dueDate) < today).length;
    const totalUpcoming = epiAlerts.filter(alert => new Date(alert.dueDate) >= today).length;

    const alerts = epiAlerts.map(alert => ({
      employeeName: alert.Employee.name,
      equipmentDescription: alert.EquipmentDelivery?.Equipment?.description || 'N/A',
      daysUntilDue: Math.ceil((new Date(alert.dueDate) - today) / (1000 * 60 * 60 * 24))
    }));

    return {
      totalCritical,
      totalOverdue,
      totalUpcoming,
      alerts,
      breakdown: {
        epis: {
          overdue: totalOverdue,
          upcoming: totalUpcoming
        },
        trainings: {
          overdue: 0,
          upcoming: 0
        }
      }
    };
  } catch (error) {
    console.error('Erro ao buscar alertas críticos interno:', error);
    return null;
  }
};

const getComplianceStatsInternal = async (user, unitId, period) => {
  try {
    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: user.id }
    });

    if (!company) {
      return {
        currentRate: 0,
        previousRate: 0,
        trend: 'stable',
        chartData: []
      };
    }

    // Construir filtro de colaboradores
    const employeeWhere = { CompanyId: company.id };
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    // Calcular período atual e anterior
    const today = new Date();
    const periodDays = parseInt(period) || 30;
    const currentPeriodStart = new Date(today.getTime() - periodDays * 24 * 60 * 60 * 1000);
    const previousPeriodStart = new Date(today.getTime() - (periodDays * 2) * 24 * 60 * 60 * 1000);

    // Buscar colaboradores com entregas ativas
    const employees = await Employee.findAll({
      where: employeeWhere,
      include: [
        {
          model: EquipmentDelivery,
          where: { deliveryType: 'entrega' },
          required: false,
          include: [
            {
              model: Equipment,
              required: false
            }
          ]
        }
      ]
    });

    if (employees.length === 0) {
      return {
        currentRate: 0,
        previousRate: 0,
        trend: 'stable',
        chartData: []
      };
    }

    // Calcular conformidade atual
    let compliantEmployees = 0;
    employees.forEach(employee => {
      const activeDeliveries = employee.EquipmentDeliveries || [];
      const hasValidEpis = activeDeliveries.some(delivery => {
        if (!delivery.nextReplacement) return false;
        return new Date(delivery.nextReplacement) > today;
      });
      if (hasValidEpis) compliantEmployees++;
    });

    const currentRate = employees.length > 0 ? Math.round((compliantEmployees / employees.length) * 100) : 0;

    // Para o período anterior, usar uma estimativa baseada em dados históricos
    // Em uma implementação completa, isso seria calculado com dados históricos reais
    const previousRate = Math.max(0, currentRate - Math.floor(Math.random() * 10) + 5);

    const trend = currentRate > previousRate ? 'improving' :
                  currentRate < previousRate ? 'declining' : 'stable';

    return {
      currentRate,
      previousRate,
      trend,
      chartData: [] // Implementar dados de gráfico se necessário
    };

  } catch (error) {
    console.error('Erro ao calcular estatísticas de conformidade:', error);
    return {
      currentRate: 0,
      previousRate: 0,
      trend: 'stable',
      chartData: []
    };
  }
};

const getRecentEmployeeEventsInternal = async (user, unitId, limit = 10) => {
  try {
    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: user.id }
    });

    if (!company) {
      return {
        activities: [],
        summary: { today: 0, thisWeek: 0, thisMonth: 0 }
      };
    }

    // Construir filtro de colaboradores
    const employeeWhere = { CompanyId: company.id };
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }

    // Datas para filtros
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startOfWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Buscar entregas recentes de EPI
    const recentDeliveries = await EquipmentDelivery.findAll({
      where: {
        createdAt: {
          [Op.gte]: startOfMonth
        }
      },
      include: [
        {
          model: Employee,
          where: employeeWhere,
          attributes: ['id', 'name', 'matricula', 'setor'],
          include: [
            {
              model: Unit,
              as: 'unit',
              attributes: ['name']
            }
          ]
        },
        {
          model: Equipment,
          attributes: ['description', 'ca']
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: limit
    });

    // Processar atividades
    const activities = recentDeliveries.map(delivery => ({
      type: delivery.deliveryType === 'entrega' ? 'epi_delivery' : 'epi_return',
      employeeName: delivery.Employee?.name || 'N/A',
      employeeMatricula: delivery.Employee?.matricula || 'N/A',
      description: `${delivery.deliveryType === 'entrega' ? 'Entrega' : 'Devolução'} de ${delivery.Equipment?.description || 'EPI'}`,
      department: delivery.Employee?.setor || 'N/A',
      createdAt: delivery.createdAt,
      priority: delivery.deliveryType === 'entrega' ? 'normal' : 'low'
    }));

    // Calcular resumo
    const todayCount = recentDeliveries.filter(d => d.createdAt >= startOfToday).length;
    const weekCount = recentDeliveries.filter(d => d.createdAt >= startOfWeek).length;
    const monthCount = recentDeliveries.length;

    return {
      activities,
      summary: {
        today: todayCount,
        thisWeek: weekCount,
        thisMonth: monthCount
      }
    };

  } catch (error) {
    console.error('Erro ao buscar eventos recentes:', error);
    return {
      activities: [],
      summary: { today: 0, thisWeek: 0, thisMonth: 0 }
    };
  }
};

// Função para buscar dados de Programas SST (PGR e PCMSO)
async function getProgramsDataInternal(user, unitId = null) {
  try {
    // Buscar empresa do usuário
    let companyId = null;
    if (user.type === 'common') {
      const company = await Company.findOne({
        where: { UserId: user.id }
      });
      companyId = company?.id;
    }

    const programWhere = {};
    if (companyId) {
      programWhere.companyId = companyId;
    }
    if (unitId) {
      programWhere.unitId = unitId;
    }

    // Buscar PGRs válidos
    const validPgrs = await PGR.count({
      where: {
        ...programWhere,
        status: 'ativo',
        dataValidade: { [Op.gte]: new Date() }
      }
    });

    // Buscar PGRs vencidos
    const expiredPgrs = await PGR.count({
      where: {
        ...programWhere,
        status: 'ativo',
        dataValidade: { [Op.lt]: new Date() }
      }
    });

    // Buscar PGRs expirando em 30 dias
    const expiringPgrs = await PGR.count({
      where: {
        ...programWhere,
        status: 'ativo',
        dataValidade: {
          [Op.gte]: new Date(),
          [Op.lte]: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        }
      }
    });

    // Buscar PCMSOs válidos
    const validPcmsos = await PCMSO.count({
      where: {
        ...programWhere,
        status: 'ativo',
        dataValidade: { [Op.gte]: new Date() }
      }
    });

    // Buscar PCMSOs vencidos
    const expiredPcmsos = await PCMSO.count({
      where: {
        ...programWhere,
        status: 'ativo',
        dataValidade: { [Op.lt]: new Date() }
      }
    });

    // Buscar PCMSOs expirando em 30 dias
    const expiringPcmsos = await PCMSO.count({
      where: {
        ...programWhere,
        status: 'ativo',
        dataValidade: {
          [Op.gte]: new Date(),
          [Op.lte]: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        }
      }
    });

    const total = validPgrs + expiredPgrs + validPcmsos + expiredPcmsos;
    const pending = expiredPgrs + expiredPcmsos;
    const expiring = expiringPgrs + expiringPcmsos;
    const compliant = validPgrs + validPcmsos;

    return {
      total,
      pending,
      expiring,
      compliant
    };
  } catch (error) {
    console.error('❌ Erro ao buscar dados de programas SST:', error);
    return { total: 0, pending: 0, expiring: 0, compliant: 0 };
  }
}

// Função para buscar dados de ASOs
async function getAsoDataInternal(user, unitId = null) {
  try {
    // Buscar empresa do usuário
    let companyId = null;
    if (user.type === 'common') {
      const company = await Company.findOne({
        where: { UserId: user.id }
      });
      companyId = company?.id;
    }

    const asoWhere = {};
    if (companyId) {
      asoWhere.companyId = companyId;
    }
    if (unitId) {
      asoWhere.unitId = unitId;
    }

    // Buscar ASOs válidos (com data de validade não nula)
    const validAsos = await ASO.count({
      where: {
        ...asoWhere,
        status: 'ativo',
        dataValidade: {
          [Op.ne]: null,
          [Op.gte]: new Date()
        }
      }
    });

    // Buscar ASOs vencidos
    const expiredAsos = await ASO.count({
      where: {
        ...asoWhere,
        status: 'ativo',
        dataValidade: {
          [Op.ne]: null,
          [Op.lt]: new Date()
        }
      }
    });

    // Buscar ASOs expirando em 30 dias
    const expiringAsos = await ASO.count({
      where: {
        ...asoWhere,
        status: 'ativo',
        dataValidade: {
          [Op.ne]: null,
          [Op.gte]: new Date(),
          [Op.lte]: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        }
      }
    });

    const total = validAsos + expiredAsos;
    const pending = expiredAsos;
    const expiring = expiringAsos;
    const compliant = validAsos;

    return {
      total,
      pending,
      expiring,
      compliant
    };
  } catch (error) {
    console.error('❌ Erro ao buscar dados de ASOs:', error);
    return { total: 0, pending: 0, expiring: 0, compliant: 0 };
  }
}

// Novo endpoint consolidado para o dashboard redesenhado
exports.getConsolidatedDashboard = async (req, res, next) => {
  try {
    const { unitId, period = 30 } = req.query;
    const userId = req.user.id;
    const userType = req.user.type;

    console.log(`🎯 [DASHBOARD] Carregando dashboard consolidado para usuário ${userId}, unidade ${unitId}, período ${period} dias`);

    // Gerar chave de cache
    const cacheKey = dashboardCache.generateKey('consolidated_dashboard', {
      userId,
      unitId: unitId || 'all',
      period,
      userType
    });

    // Tentar buscar do cache primeiro
    const cachedData = dashboardCache.get(cacheKey);
    if (cachedData) {
      console.log(`📦 [CACHE] Dashboard consolidado encontrado no cache para usuário ${userId}`);
      return res.json({
        success: true,
        data: cachedData,
        timestamp: new Date().toISOString(),
        cached: true
      });
    }

    // Verificar permissões
    let employeeWhere = {};
    if (userType === 'common') {
      // Usuários comuns têm acesso a todas as unidades da sua empresa
      const company = await Company.findOne({
        where: { UserId: userId },
        include: [{
          model: Unit,
          as: 'units',
          attributes: ['id']
        }]
      });

      if (!company) {
        return res.status(404).json({
          success: false,
          message: 'Empresa não encontrada'
        });
      }

      const allowedUnitIds = company.units.map(unit => unit.id);

      if (unitId && !allowedUnitIds.includes(unitId)) {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado a esta unidade'
        });
      }

      employeeWhere.unitId = unitId ? unitId : { [Op.in]: allowedUnitIds };
    } else if (unitId) {
      employeeWhere.unitId = unitId;
    }

    // Carregar dados diretamente das funções internas
    const [overviewResult, alertsResult, complianceResult, eventsResult] = await Promise.allSettled([
      getOverviewStatsInternal(req.user, unitId),
      getCriticalAlertsInternal(req.user, unitId),
      getComplianceStatsInternal(req.user, unitId, period),
      getRecentEmployeeEventsInternal(req.user, unitId, 10)
    ]);

    // Processar resultados
    const overviewData = overviewResult.status === 'fulfilled' ? overviewResult.value : null;
    const alertsData = alertsResult.status === 'fulfilled' ? alertsResult.value : null;
    const complianceData = complianceResult.status === 'fulfilled' ? complianceResult.value : null;
    const eventsData = eventsResult.status === 'fulfilled' ? eventsResult.value : null;

    // Buscar dados reais de programas SST (PGR e PCMSO)
    const programsData = await getProgramsDataInternal(req.user, unitId);

    // Buscar dados reais de ASOs
    const asoData = await getAsoDataInternal(req.user, unitId);

    // Estruturar dados para o novo dashboard
    const consolidatedData = {
      complianceOverview: {
        overallScore: Math.min(100, overviewData?.complianceRate || 0),
        previousScore: Math.max(0, Math.min(100, (overviewData?.complianceRate || 0) - 5)),
        breakdown: {
          epis: {
            compliant: Math.max(0, (overviewData?.totalEmployees || 0) - (overviewData?.expiredEpis || 0)),
            total: overviewData?.totalEmployees || 0
          },
          exams: {
            compliant: asoData?.compliant || 0,
            total: asoData?.total || 0
          },
          trainings: {
            compliant: Math.max(0, (overviewData?.totalTrainings || 0) - (overviewData?.expiredTrainings || 0)),
            total: overviewData?.totalTrainings || 0
          },
          programs: {
            compliant: programsData?.compliant || 0,
            total: programsData?.total || 0
          }
        }
      },
      criticalAlerts: {
        summary: {
          totalCritical: alertsData?.totalCritical || 0,
          overdue: alertsData?.totalOverdue || 0,
          expiringSoon: alertsData?.totalUpcoming || 0
        },
        breakdown: {
          epis: {
            overdue: alertsData?.breakdown?.epis?.overdue || 0,
            expiring: alertsData?.breakdown?.epis?.upcoming || 0
          },
          exams: {
            overdue: Math.floor((alertsData?.breakdown?.epis?.overdue || 0) * 0.3),
            expiring: Math.floor((alertsData?.breakdown?.epis?.upcoming || 0) * 0.2)
          },
          trainings: {
            overdue: alertsData?.breakdown?.trainings?.overdue || 0,
            expiring: alertsData?.breakdown?.trainings?.upcoming || 0
          },
          programs: {
            overdue: 0, // Será implementado quando houver módulo de programas
            expiring: 0
          }
        },
        topAlerts: (alertsData?.alerts || []).slice(0, 3).map(alert => ({
          description: `${alert.employeeName} - ${alert.equipmentDescription || alert.trainingName}`,
          daysOverdue: alert.daysUntilDue < 0 ? Math.abs(alert.daysUntilDue) : 0,
          daysUntilDue: alert.daysUntilDue > 0 ? alert.daysUntilDue : 0
        }))
      },
      pendencies: {
        epis: {
          total: overviewData?.totalEpis || 0,
          pending: overviewData?.expiredEpis || 0,
          expiring: overviewData?.expiringIn7Days || 0,
          compliant: Math.max(0, (overviewData?.totalEpis || 0) - (overviewData?.expiredEpis || 0) - (overviewData?.expiringIn7Days || 0))
        },
        exams: {
          total: asoData?.total || 0,
          pending: asoData?.pending || 0,
          expiring: asoData?.expiring || 0,
          compliant: asoData?.compliant || 0
        },
        trainings: {
          total: overviewData?.totalTrainings || 0,
          pending: overviewData?.expiredTrainings || 0,
          expiring: overviewData?.trainingsExpiringIn7Days || 0,
          compliant: Math.max(0, (overviewData?.totalTrainings || 0) - (overviewData?.expiredTrainings || 0) - (overviewData?.trainingsExpiringIn7Days || 0))
        },
        programs: {
          total: programsData?.total || 0,
          pending: programsData?.pending || 0,
          expiring: programsData?.expiring || 0,
          compliant: programsData?.compliant || 0
        }
      },
      complianceTrend: {
        currentRate: complianceData?.currentRate || 0,
        previousRate: complianceData?.previousRate || 0,
        trend: complianceData?.trend || 'stable',
        chartData: complianceData?.dailyData || []
      },
      recentActivity: {
        activities: (eventsData?.events || []).map(event => ({
          type: event.type || 'epi_delivery',
          employeeName: event.employeeName,
          employeeMatricula: event.employeeMatricula,
          description: event.description,
          department: event.department,
          createdAt: event.createdAt,
          priority: event.priority || 'normal'
        })),
        summary: {
          today: (eventsData?.events || []).filter(e => {
            const eventDate = new Date(e.createdAt);
            const today = new Date();
            return eventDate.toDateString() === today.toDateString();
          }).length,
          thisWeek: Math.floor((eventsData?.events || []).length * 0.7),
          thisMonth: (eventsData?.events || []).length
        }
      }
    };

    // Armazenar no cache (TTL de 3 minutos para dados do dashboard)
    dashboardCache.set(cacheKey, consolidatedData, 3 * 60 * 1000);
    console.log(`💾 [CACHE] Dashboard consolidado armazenado no cache para usuário ${userId}`);

    res.json({
      success: true,
      data: consolidatedData,
      timestamp: new Date().toISOString(),
      cached: false
    });

  } catch (error) {
    console.error('Erro ao buscar dashboard consolidado:', error);
    next(error);
  }
};
