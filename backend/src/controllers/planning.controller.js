const { EquipmentDelivery, Employee, Equipment, Unit, Company, AuxiliarUnitAccess } = require('../models');
const { Op } = require('sequelize');
const planningPdfService = require('../services/planningPdfService');
const AuditService = require('../services/auditService');

/**
 * Buscar reposições planejadas por período
 */
exports.getReplacementPlanning = async (req, res, next) => {
  try {
    const { startDate, endDate, unitId } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Validação de parâmetros obrigatórios
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Data de início e fim são obrigatórias'
      });
    }

    // Validar formato das datas
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Formato de data inválido'
      });
    }

    if (start > end) {
      return res.status(400).json({
        success: false,
        message: 'Data de início deve ser anterior à data de fim'
      });
    }

    // Construir filtros de colaboradores baseado no papel do usuário
    let employeeWhere = {};

    if (userRole === 'admin') {
      // Admin vê todos os colaboradores
      if (unitId) {
        employeeWhere.UnitId = unitId;
      }
    } else if (userRole === 'auxiliar') {
      // Usuário auxiliar: apenas unidades específicas
      const accessibleUnits = await AuxiliarUnitAccess.findAll({
        where: { UserId: userId },
        attributes: ['UnitId']
      });

      const unitIds = accessibleUnits.map(access => access.UnitId);
      
      if (unitIds.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Usuário não tem acesso a nenhuma unidade'
        });
      }

      if (unitId && unitIds.includes(unitId)) {
        employeeWhere.UnitId = unitId;
      } else {
        employeeWhere.UnitId = { [Op.in]: unitIds };
      }
    } else {
      // Usuário comum: apenas colaboradores da sua empresa
      const companies = await Company.findAll({
        where: { UserId: userId },
        attributes: ['id']
      });

      if (companies.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Usuário não possui empresas associadas'
        });
      }

      const companyIds = companies.map(company => company.id);
      employeeWhere.CompanyId = { [Op.in]: companyIds };

      if (unitId) {
        employeeWhere.UnitId = unitId;
      }
    }

    // Buscar entregas que vencerão no período especificado
    const upcomingReplacements = await EquipmentDelivery.findAll({
      where: {
        deliveryType: 'entrega',
        nextReplacement: {
          [Op.between]: [start, end]
        }
      },
      include: [
        {
          model: Employee,
          where: employeeWhere,
          attributes: ['id', 'name', 'matricula', 'setor', 'funcao', 'UnitId', 'CompanyId'],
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
          model: Equipment,
          attributes: ['id', 'ca', 'description', 'protectionType']
        }
      ],
      order: [['nextReplacement', 'ASC']]
    });

    // Processar e agrupar dados
    const processedData = processReplacementData(upcomingReplacements);

    return res.status(200).json({
      success: true,
      data: processedData,
      filters: {
        startDate,
        endDate,
        unitId: unitId || null
      },
      count: upcomingReplacements.length
    });

  } catch (error) {
    console.error('Erro ao buscar planejamento de reposições:', error);
    next(error);
  }
};

/**
 * Processar e agrupar dados de reposições
 */
function processReplacementData(deliveries) {
  const summary = {
    totalReplacements: deliveries.length,
    uniqueEmployees: new Set(deliveries.map(d => d.Employee.id)).size,
    equipmentTypes: new Set(deliveries.map(d => d.Equipment.description)).size
  };

  // Agrupar por data
  const byDate = {};
  deliveries.forEach(delivery => {
    const date = delivery.nextReplacement.toISOString().split('T')[0];
    
    if (!byDate[date]) {
      byDate[date] = [];
    }

    byDate[date].push({
      employeeId: delivery.Employee.id,
      employeeName: delivery.Employee.name,
      employeeMatricula: delivery.Employee.matricula,
      sector: delivery.Employee.setor,
      function: delivery.Employee.funcao,
      unitName: delivery.Employee.unit?.name || 'N/A',
      equipmentId: delivery.Equipment.id,
      equipmentDescription: delivery.Equipment.description,
      equipmentCA: delivery.Equipment.ca,
      protectionType: delivery.Equipment.protectionType,
      quantity: delivery.quantity,
      deliveryId: delivery.id,
      nextReplacement: delivery.nextReplacement
    });
  });

  // Converter para array ordenado
  const byDateArray = Object.keys(byDate)
    .sort()
    .map(date => ({
      date,
      replacements: byDate[date]
    }));

  // Agrupar por equipamento
  const equipmentGroups = {};
  deliveries.forEach(delivery => {
    const key = `${delivery.Equipment.description}_${delivery.Equipment.ca}`;
    
    if (!equipmentGroups[key]) {
      equipmentGroups[key] = {
        equipmentDescription: delivery.Equipment.description,
        equipmentCA: delivery.Equipment.ca,
        protectionType: delivery.Equipment.protectionType,
        totalQuantity: 0,
        employees: new Set()
      };
    }

    equipmentGroups[key].totalQuantity += delivery.quantity;
    equipmentGroups[key].employees.add(delivery.Employee.name);
  });

  const byEquipment = Object.values(equipmentGroups).map(group => ({
    ...group,
    employees: Array.from(group.employees)
  }));

  // Agrupar por setor
  const sectorGroups = {};
  deliveries.forEach(delivery => {
    const sector = delivery.Employee.setor || 'Sem Setor';
    
    if (!sectorGroups[sector]) {
      sectorGroups[sector] = {
        sectorName: sector,
        totalReplacements: 0,
        equipmentTypes: new Set()
      };
    }

    sectorGroups[sector].totalReplacements += 1;
    sectorGroups[sector].equipmentTypes.add(delivery.Equipment.description);
  });

  const bySector = Object.values(sectorGroups).map(group => ({
    ...group,
    equipmentTypes: Array.from(group.equipmentTypes)
  }));

  return {
    summary,
    byDate: byDateArray,
    byEquipment,
    bySector
  };
}

/**
 * Gerar PDF do planejamento de reposições
 */
exports.generatePlanningPDF = async (req, res, next) => {
  try {
    const { startDate, endDate, unitId } = req.query;
    const userId = req.user.id;

    console.log('📄 Gerando PDF do planejamento de EPIs...');
    console.log('🔍 Parâmetros recebidos:', { startDate, endDate, unitId, userId });

    // Validação de parâmetros obrigatórios
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Data de início e fim são obrigatórias'
      });
    }

    // Buscar dados do planejamento usando a mesma lógica do endpoint principal
    console.log('🔍 Buscando dados do planejamento...');
    const planningData = await exports.getReplacementPlanningData(req);
    console.log('📊 Dados encontrados:', {
      hasData: !!planningData,
      byDateLength: planningData?.byDate?.length || 0,
      summary: planningData?.summary
    });

    if (!planningData || !planningData.byDate || planningData.byDate.length === 0) {
      console.log('❌ Nenhuma reposição encontrada');
      return res.status(404).json({
        success: false,
        message: 'Nenhuma reposição encontrada para o período selecionado'
      });
    }

    // Gerar PDF usando o serviço com filtros
    console.log('📄 Iniciando geração do PDF...');
    const pdfBuffer = await planningPdfService.generatePlanningPDF(planningData, {
      startDate,
      endDate,
      unitId
    });
    console.log('✅ PDF gerado com sucesso, tamanho:', pdfBuffer.length, 'bytes');

    // Configurar headers para download
    const fileName = `planejamento_epis_${startDate}_${endDate}_${Date.now()}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'no-cache');

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'PLANNING_PDF_GENERATE',
      resourceType: 'REPORT',
      resourceId: null,
      resourceName: `Planejamento EPIs PDF - ${startDate} a ${endDate}`,
      description: `PDF do planejamento de EPIs gerado para período ${startDate} a ${endDate}`,
      newValues: {
        startDate,
        endDate,
        unitId,
        fileName,
        totalReplacements: planningData.summary.totalReplacements,
        uniqueEmployees: planningData.summary.uniqueEmployees,
        equipmentTypes: planningData.summary.equipmentTypes
      },
      req
    });

    console.log(`✅ PDF do planejamento gerado com sucesso: ${fileName}`);

    // Enviar PDF como binário
    return res.end(pdfBuffer, 'binary');

  } catch (error) {
    console.error('❌ Erro ao gerar PDF do planejamento:', error);
    next(error);
  }
};

/**
 * Função auxiliar para buscar dados do planejamento (reutilizada)
 */
exports.getReplacementPlanningData = async (req) => {
  const { startDate, endDate, unitId } = req.query;
  const userId = req.user.id;
  const userRole = req.user.role;

  // Construir filtros de colaboradores baseado no papel do usuário
  let employeeWhere = {};

  if (userRole === 'admin') {
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }
  } else if (userRole === 'auxiliar') {
    const accessibleUnits = await AuxiliarUnitAccess.findAll({
      where: { UserId: userId },
      attributes: ['UnitId']
    });

    const unitIds = accessibleUnits.map(access => access.UnitId);

    if (unitIds.length === 0) {
      return { summary: { totalReplacements: 0, uniqueEmployees: 0, equipmentTypes: 0 }, byDate: [], byEquipment: [], bySector: [] };
    }

    if (unitId && unitIds.includes(parseInt(unitId))) {
      employeeWhere.UnitId = unitId;
    } else {
      employeeWhere.UnitId = { [Op.in]: unitIds };
    }
  } else {
    const company = await Company.findOne({
      where: { UserId: userId }
    });

    if (!company) {
      return { summary: { totalReplacements: 0, uniqueEmployees: 0, equipmentTypes: 0 }, byDate: [], byEquipment: [], bySector: [] };
    }

    employeeWhere.CompanyId = company.id;
    if (unitId) {
      employeeWhere.UnitId = unitId;
    }
  }

  // Buscar entregas que vencem no período
  const deliveries = await EquipmentDelivery.findAll({
    where: {
      deliveryType: 'entrega',
      nextReplacement: {
        [Op.between]: [new Date(startDate), new Date(endDate)]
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
            attributes: ['id', 'name']
          }
        ]
      },
      {
        model: Equipment,
        attributes: ['id', 'description', 'ca', 'protectionType']
      }
    ],
    order: [['nextReplacement', 'ASC']]
  });

  return processReplacementData(deliveries);
};
