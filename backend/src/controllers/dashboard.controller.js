const { Op } = require('sequelize');
const { 
  User, 
  Company, 
  Unit, 
  Employee, 
  Equipment, 
  EquipmentDelivery, 
  Alert, 
  EmployeeEvent 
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

    res.json({
      success: true,
      data: {
        totalEmployees,
        activeEmployees,
        awayEmployees,
        terminatedEmployees,
        complianceRate,
        totalEpis,
        deliveriesToday,
        deliveriesWeek,
        deliveriesMonth,
        criticalAlerts,
        expiredEpis,
        expiringIn7Days,
        expiringIn30Days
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

    const alerts = await Alert.findAll({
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
      limit: 20
    });

    const totalOverdue = await Alert.count({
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

    const totalCritical = await Alert.count({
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

    const totalUpcoming = await Alert.count({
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

    // Formatar alertas
    const formattedAlerts = alerts.map(alert => ({
      id: alert.id,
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
