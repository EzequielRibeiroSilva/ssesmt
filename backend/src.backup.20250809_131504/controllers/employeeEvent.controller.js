const { EmployeeEvent, Employee, User, Company, AuxiliarUnitAccess, sequelize } = require('../models');
const { Op } = require('sequelize');

// Criar novo evento de colaborador
exports.createEmployeeEvent = async (req, res, next) => {
  try {
    const { employeeId, eventType, previousValue, newValue, reason } = req.body;

    let employee;

    if (req.user.type === 'auxiliar') {
      // Para auxiliares: verificar se tem acesso à unidade do colaborador
      const allowedUnits = await AuxiliarUnitAccess.findAll({
        where: { auxiliarId: req.user.id },
        attributes: ['unitId']
      });

      const allowedUnitIds = allowedUnits.map(access => access.unitId);

      employee = await Employee.findOne({
        where: {
          id: employeeId,
          UnitId: { [Op.in]: allowedUnitIds }
        }
      });
    } else {
      // Para usuários comuns: verificar se o colaborador pertence à empresa do usuário
      employee = await Employee.findOne({
        where: { id: employeeId },
        include: [{
          model: Company,
          where: { UserId: req.user.id }
        }]
      });
    }

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Colaborador não encontrado ou não autorizado'
      });
    }

    // Criar evento imutável
    const event = await EmployeeEvent.create({
      employeeId,
      eventType,
      previousValue,
      newValue,
      reason,
      eventDate: new Date(),
      createdBy: req.user.id
    });

    // Buscar evento criado com dados do criador
    const eventWithCreator = await EmployeeEvent.findByPk(event.id, {
      include: [{
        model: User,
        as: 'creator',
        attributes: ['id', 'name', 'email']
      }]
    });

    res.status(201).json({
      success: true,
      message: 'Evento registrado com sucesso',
      data: eventWithCreator
    });

  } catch (error) {
    console.error('Erro ao criar evento:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor',
      error: error.message
    });
  }
};

// Buscar eventos de um colaborador
exports.getEmployeeEvents = async (req, res, next) => {
  try {
    const { employeeId } = req.params;

    let employee;

    if (req.user.type === 'auxiliar') {
      // Para auxiliares: verificar se tem acesso à unidade do colaborador
      const allowedUnits = await AuxiliarUnitAccess.findAll({
        where: { auxiliarId: req.user.id },
        attributes: ['unitId']
      });

      const allowedUnitIds = allowedUnits.map(access => access.unitId);

      employee = await Employee.findOne({
        where: {
          id: employeeId,
          UnitId: { [Op.in]: allowedUnitIds }
        }
      });
    } else {
      // Para usuários comuns: verificar se o colaborador pertence à empresa do usuário
      employee = await Employee.findOne({
        where: { id: employeeId },
        include: [{
          model: Company,
          where: { UserId: req.user.id }
        }]
      });
    }

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Colaborador não encontrado ou não autorizado'
      });
    }

    // Buscar eventos do colaborador
    const events = await EmployeeEvent.findAll({
      where: { employeeId },
      include: [{
        model: User,
        as: 'creator',
        attributes: ['id', 'name', 'email']
      }],
      order: [['eventDate', 'DESC']]
    });

    res.json({
      success: true,
      count: events.length,
      data: events
    });

  } catch (error) {
    console.error('Erro ao buscar eventos:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor',
      error: error.message
    });
  }
};

// Buscar todos os eventos (para auditoria)
exports.getAllEvents = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, eventType, startDate, endDate } = req.query;
    const offset = (page - 1) * limit;

    // Construir filtros
    const whereClause = {};
    
    if (eventType) {
      whereClause.eventType = eventType;
    }

    if (startDate && endDate) {
      whereClause.eventDate = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    let events;

    if (req.user.type === 'auxiliar') {
      // Para auxiliares: buscar eventos apenas de colaboradores das unidades permitidas
      const allowedUnits = await AuxiliarUnitAccess.findAll({
        where: { auxiliarId: req.user.id },
        attributes: ['unitId']
      });

      const allowedUnitIds = allowedUnits.map(access => access.unitId);

      events = await EmployeeEvent.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: Employee,
            as: 'employee',
            attributes: ['id', 'name', 'matricula'],
            where: { UnitId: { [Op.in]: allowedUnitIds } }
          },
          {
            model: User,
            as: 'creator',
            attributes: ['id', 'name', 'email']
          }
        ],
        order: [['eventDate', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
    } else {
      // Para usuários comuns: buscar eventos apenas de colaboradores da empresa do usuário
      events = await EmployeeEvent.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: Employee,
            as: 'employee',
            attributes: ['id', 'name', 'matricula'],
            include: [{
              model: Company,
              where: { UserId: req.user.id },
              attributes: []
            }]
          },
          {
            model: User,
            as: 'creator',
            attributes: ['id', 'name', 'email']
          }
        ],
        order: [['eventDate', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
    }

    res.json({
      success: true,
      count: events.count,
      totalPages: Math.ceil(events.count / limit),
      currentPage: parseInt(page),
      data: events.rows
    });

  } catch (error) {
    console.error('Erro ao buscar todos os eventos:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor',
      error: error.message
    });
  }
};

// Obter estatísticas de eventos
exports.getEventStats = async (req, res, next) => {
  try {
    const { period = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - period);

    let stats;

    if (req.user.type === 'auxiliar') {
      // Para auxiliares: buscar estatísticas apenas de colaboradores das unidades permitidas
      const allowedUnits = await AuxiliarUnitAccess.findAll({
        where: { auxiliarId: req.user.id },
        attributes: ['unitId']
      });

      const allowedUnitIds = allowedUnits.map(access => access.unitId);

      stats = await EmployeeEvent.findAll({
        attributes: [
          'eventType',
          [sequelize.fn('COUNT', sequelize.col('EmployeeEvent.id')), 'count']
        ],
        include: [{
          model: Employee,
          as: 'employee',
          attributes: [],
          where: { UnitId: { [Op.in]: allowedUnitIds } }
        }],
        where: {
          eventDate: {
            [Op.gte]: startDate
          }
        },
        group: ['eventType'],
        raw: true
      });
    } else {
      // Para usuários comuns: buscar estatísticas apenas de colaboradores da empresa do usuário
      stats = await EmployeeEvent.findAll({
        attributes: [
          'eventType',
          [sequelize.fn('COUNT', sequelize.col('EmployeeEvent.id')), 'count']
        ],
        include: [{
          model: Employee,
          as: 'employee',
          attributes: [],
          include: [{
            model: Company,
            where: { UserId: req.user.id },
            attributes: []
          }]
        }],
        where: {
          eventDate: {
            [Op.gte]: startDate
          }
        },
        group: ['eventType'],
        raw: true
      });
    }

    res.json({
      success: true,
      period: `${period} dias`,
      data: stats
    });

  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor',
      error: error.message
    });
  }
};
