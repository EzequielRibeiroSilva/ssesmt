const { Alert, Employee, EquipmentDelivery, Equipment, Company, Unit } = require('../models');
const PGRAlertService = require('../services/pgrAlertService');
const ASOAlertService = require('../services/asoAlertService');
const PCMSOAlertService = require('../services/pcmsoAlertService');
const TrainingAlertService = require('../services/trainingAlertService');
const ASOReportService = require('../services/asoReportService');
const PGRReportService = require('../services/pgrReportService');
const PCMSOReportService = require('../services/pcmsoReportService');
const TrainingReportService = require('../services/trainingReportService');
const AuditService = require('../services/auditService');

// Get all alerts for the current user's company
exports.getAllAlerts = async (req, res, next) => {
  try {
    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Get all alerts for employees in this company
    const alerts = await Alert.findAll({
      include: [
        {
          model: Employee,
          where: { CompanyId: company.id },
          attributes: ['id', 'name', 'matricula', 'setor', 'funcao']
        },
        {
          model: EquipmentDelivery,
          include: [{ model: Equipment, attributes: ['id', 'ca', 'description'] }]
        }
      ],
      order: [['dueDate', 'ASC']]
    });

    return res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts
    });
  } catch (error) {
    next(error);
  }
};

// Get pending alerts for the current user's company (EPI + PGR)
exports.getPendingAlerts = async (req, res, next) => {
  try {
    const { unitId, includeTypes = 'all' } = req.query; // Novo parâmetro para tipos de alerta

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    let allAlerts = [];

    // 🔧 ALERTAS DE EPI (lógica original)
    if (includeTypes === 'all' || includeTypes === 'epi') {
      // Construir filtros para Employee
      const employeeWhere = { CompanyId: company.id };

      // Se unitId foi fornecido, filtrar por unidade
      if (unitId) {
        // Verificar se a unidade pertence à empresa do usuário
        const unit = await Unit.findOne({
          where: {
            id: unitId,
            CompanyId: company.id
          }
        });

        if (!unit) {
          return res.status(404).json({
            success: false,
            message: 'Unit not found or not authorized'
          });
        }

        employeeWhere.UnitId = unitId;
      }

      // Get pending EPI alerts for employees in this company/unit
      const epiAlerts = await Alert.findAll({
        where: { status: 'pending' },
        include: [
          {
            model: Employee,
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
            model: EquipmentDelivery,
            include: [{
              model: Equipment,
              attributes: ['id', 'ca', 'description'],
              required: false
            }]
          }
        ],
        order: [['dueDate', 'ASC']]
      });

      // Adicionar tipo 'epi' aos alertas de EPI
      const epiAlertsWithType = epiAlerts.map(alert => ({
        ...alert.toJSON(),
        type: 'epi'
      }));
      allAlerts = [...allAlerts, ...epiAlertsWithType];
    }

    // 🆕 ALERTAS DE PGR (nova funcionalidade)
    if (includeTypes === 'all' || includeTypes === 'pgr') {
      try {
        const pgrAlerts = await PGRAlertService.getPendingPGRAlerts(company.id, unitId);
        allAlerts = [...allAlerts, ...pgrAlerts];
      } catch (pgrError) {
        console.error('❌ Erro ao buscar alertas de PGR:', pgrError);
        // Não falhar a requisição se apenas os alertas de PGR falharem
      }
    }

    // 🆕 ALERTAS DE ASO (nova funcionalidade)
    if (includeTypes === 'all' || includeTypes === 'aso') {
      try {
        const asoAlerts = await ASOAlertService.getPendingASOAlerts(company.id, unitId);
        allAlerts = [...allAlerts, ...asoAlerts];
      } catch (asoError) {
        console.error('❌ Erro ao buscar alertas de ASO:', asoError);
        // Não falhar a requisição se apenas os alertas de ASO falharem
      }
    }

    // 🆕 ALERTAS DE PCMSO (nova funcionalidade)
    if (includeTypes === 'all' || includeTypes === 'pcmso') {
      try {
        const pcmsoAlerts = await PCMSOAlertService.getPendingPCMSOAlerts(company.id, unitId);
        allAlerts = [...allAlerts, ...pcmsoAlerts];
      } catch (pcmsoError) {
        console.error('❌ Erro ao buscar alertas de PCMSO:', pcmsoError);
        // Não falhar a requisição se apenas os alertas de PCMSO falharem
      }
    }

    // 🆕 ALERTAS DE TREINAMENTO (nova funcionalidade)
    if (includeTypes === 'all' || includeTypes === 'training') {
      try {
        const trainingAlerts = await TrainingAlertService.getPendingTrainingAlerts(company.id, unitId);
        // Adicionar tipo 'training' aos alertas de treinamento
        const trainingAlertsWithType = trainingAlerts.map(alert => ({
          ...alert,
          type: 'training'
        }));
        allAlerts = [...allAlerts, ...trainingAlertsWithType];
      } catch (trainingError) {
        console.error('❌ Erro ao buscar alertas de treinamento:', trainingError);
        // Não falhar a requisição se apenas os alertas de treinamento falharem
      }
    }

    return res.status(200).json({
      success: true,
      count: allAlerts.length,
      data: allAlerts,
      filters: {
        unitId: unitId || null,
        includeTypes
      }
    });
  } catch (error) {
    next(error);
  }
};

// 🆕 Get pending PGR alerts specifically
exports.getPendingPGRAlerts = async (req, res, next) => {
  try {
    const { unitId } = req.query;

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Validar unidade se fornecida
    if (unitId) {
      const unit = await Unit.findOne({
        where: {
          id: unitId,
          CompanyId: company.id
        }
      });

      if (!unit) {
        return res.status(404).json({
          success: false,
          message: 'Unit not found or not authorized'
        });
      }
    }

    // Buscar alertas de PGR
    const pgrAlerts = await PGRAlertService.getPendingPGRAlerts(company.id, unitId);

    return res.status(200).json({
      success: true,
      count: pgrAlerts.length,
      data: pgrAlerts,
      filters: {
        unitId: unitId || null
      }
    });
  } catch (error) {
    next(error);
  }
};

// 🆕 Get PGR alert statistics
exports.getPGRAlertStats = async (req, res, next) => {
  try {
    const { unitId } = req.query;

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Validar unidade se fornecida
    if (unitId) {
      const unit = await Unit.findOne({
        where: {
          id: unitId,
          CompanyId: company.id
        }
      });

      if (!unit) {
        return res.status(404).json({
          success: false,
          message: 'Unit not found or not authorized'
        });
      }
    }

    // Buscar estatísticas de alertas de PGR
    const stats = await PGRAlertService.getPGRAlertStats(company.id, unitId);

    return res.status(200).json({
      success: true,
      data: stats,
      filters: {
        unitId: unitId || null
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get alert by ID
exports.getAlertById = async (req, res, next) => {
  try {
    const alert = await Alert.findByPk(req.params.id, {
      include: [
        { model: Employee },
        {
          model: EquipmentDelivery,
          include: [{
            model: Equipment,
            required: false
          }]
        }
      ]
    });

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }

    // Check if user is authorized to view this alert
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || alert.Employee.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this alert'
      });
    }

    return res.status(200).json({
      success: true,
      data: alert
    });
  } catch (error) {
    next(error);
  }
};

// Update alert status
exports.updateAlertStatus = async (req, res, next) => {
  try {
    const alertId = req.params.id;
    const { status } = req.body;

    if (!status || !['pending', 'resolved'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be either pending or resolved'
      });
    }

    // Find the alert
    const alert = await Alert.findByPk(alertId, {
      include: [{ model: Employee }]
    });
    
    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }

    // Check if user is authorized to update this alert
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || alert.Employee.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this alert'
      });
    }

    // Capturar dados originais para auditoria
    const originalData = alert.toJSON();

    // Update alert status
    await alert.update({ status });

    // If resolving an alert related to equipment delivery, update the delivery status
    if (status === 'resolved' && alert.EquipmentDeliveryId) {
      await EquipmentDelivery.update(
        { status: 'resolvido' },
        { where: { id: alert.EquipmentDeliveryId } }
      );
    }

    // Log auditoria - resolução de alerta
    await AuditService.log({
      user: req.user,
      action: 'ALERT_RESOLVE',
      resourceType: 'ALERT',
      resourceId: alert.id,
      resourceName: `Alerta: ${alert.message}`,
      description: `Alerta foi ${status === 'resolved' ? 'resolvido' : 'atualizado'} para funcionário ${alert.Employee.name}`,
      oldValues: originalData,
      newValues: { status },
      req
    });

    return res.status(200).json({
      success: true,
      data: alert
    });
  } catch (error) {
    next(error);
  }
};

// Delete alert
exports.deleteAlert = async (req, res, next) => {
  try {
    const alertId = req.params.id;

    // Find the alert
    const alert = await Alert.findByPk(alertId, {
      include: [{ model: Employee }]
    });

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }

    // Check if user is authorized to delete this alert
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || alert.Employee.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this alert'
      });
    }

    // Delete the alert
    await alert.destroy();

    return res.status(200).json({
      success: true,
      message: 'Alert deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// 🆕 Get pending ASO alerts specifically
exports.getPendingASOAlerts = async (req, res, next) => {
  try {
    const { unitId } = req.query;
    const userId = req.user.id;

    console.log('🔍 [ASO ALERTS] Buscando alertas pendentes de ASO:', { userId, unitId });

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: userId }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Get pending ASO alerts
    const asoAlerts = await ASOAlertService.getPendingASOAlerts(company.id, unitId);

    return res.status(200).json({
      success: true,
      count: asoAlerts.length,
      data: asoAlerts,
      filters: {
        unitId: unitId || null,
        type: 'aso'
      }
    });

  } catch (error) {
    console.error('❌ [ASO ALERTS] Erro ao buscar alertas:', error);
    next(error);
  }
};

// 🆕 Get ASO alert statistics
exports.getASOAlertStats = async (req, res, next) => {
  try {
    const { unitId } = req.query;
    const userId = req.user.id;

    console.log('📊 [ASO ALERTS] Buscando estatísticas de alertas de ASO:', { userId, unitId });

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: userId }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Get ASO alert statistics
    const stats = await ASOAlertService.getASOAlertStats(company.id, unitId);

    return res.status(200).json({
      success: true,
      data: stats,
      filters: {
        unitId: unitId || null,
        type: 'aso'
      }
    });

  } catch (error) {
    console.error('❌ [ASO ALERTS] Erro ao calcular estatísticas:', error);
    next(error);
  }
};

// 🆕 Get ASO schedule by period (similar to EPI planning)
exports.getASOScheduleByPeriod = async (req, res, next) => {
  try {
    const { startDate, endDate, unitId } = req.query;
    const userId = req.user.id;

    console.log('📅 [ASO SCHEDULE] Buscando cronograma de ASO por período:', {
      userId, startDate, endDate, unitId
    });

    // Validação de parâmetros obrigatórios
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Data de início e fim são obrigatórias'
      });
    }

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: userId }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Get ASO schedule for the period
    const schedule = await ASOAlertService.getASOScheduleByPeriod(
      company.id,
      new Date(startDate),
      new Date(endDate),
      unitId
    );

    // Processar dados para resumo
    const summary = {
      totalExams: schedule.length,
      uniqueEmployees: new Set(schedule.map(s => s.employeeId)).size,
      examTypes: new Set(schedule.map(s => s.tipoExame)).size,
      byTipoASO: {}
    };

    // Agrupar por tipo de ASO
    schedule.forEach(exam => {
      const tipo = exam.tipoASO || 'nao_especificado';
      if (!summary.byTipoASO[tipo]) {
        summary.byTipoASO[tipo] = 0;
      }
      summary.byTipoASO[tipo]++;
    });

    return res.status(200).json({
      success: true,
      data: {
        summary,
        schedule,
        byDate: this.groupScheduleByDate(schedule)
      },
      filters: {
        startDate,
        endDate,
        unitId: unitId || null
      },
      count: schedule.length
    });

  } catch (error) {
    console.error('❌ [ASO SCHEDULE] Erro ao buscar cronograma:', error);
    next(error);
  }
};

// Helper function to group schedule by date
exports.groupScheduleByDate = (schedule) => {
  const grouped = {};

  schedule.forEach(exam => {
    const dateKey = new Date(exam.dataVencimento).toISOString().split('T')[0];

    if (!grouped[dateKey]) {
      grouped[dateKey] = {
        date: dateKey,
        exams: []
      };
    }

    // Mapear campos para compatibilidade com frontend
    const mappedExam = {
      ...exam,
      examType: exam.tipoExame, // Mapear tipoExame para examType
      expirationDate: exam.dataVencimento, // Mapear dataVencimento para expirationDate
      sector: exam.employeeSetor, // Mapear employeeSetor para sector
      unitName: exam.unitName
    };

    grouped[dateKey].exams.push(mappedExam);
  });

  return Object.values(grouped).sort((a, b) => new Date(a.date) - new Date(b.date));
};

// 🆕 Get pending PCMSO alerts specifically
exports.getPendingPCMSOAlerts = async (req, res, next) => {
  try {
    const { unitId } = req.query;
    const userId = req.user.id;

    console.log('🔍 [PCMSO ALERTS] Buscando alertas pendentes de PCMSO:', { userId, unitId });

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: userId }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Get pending PCMSO alerts
    const pcmsoAlerts = await PCMSOAlertService.getPendingPCMSOAlerts(company.id, unitId);

    return res.status(200).json({
      success: true,
      count: pcmsoAlerts.length,
      data: pcmsoAlerts,
      filters: {
        unitId: unitId || null,
        type: 'pcmso'
      }
    });

  } catch (error) {
    console.error('❌ [PCMSO ALERTS] Erro ao buscar alertas:', error);
    next(error);
  }
};

// 🆕 Get PCMSO alert statistics
exports.getPCMSOAlertStats = async (req, res, next) => {
  try {
    const { unitId } = req.query;
    const userId = req.user.id;

    console.log('📊 [PCMSO ALERTS] Buscando estatísticas de alertas de PCMSO:', { userId, unitId });

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: userId }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Get PCMSO alert statistics
    const stats = await PCMSOAlertService.getPCMSOAlertStats(company.id, unitId);

    return res.status(200).json({
      success: true,
      data: stats,
      filters: {
        unitId: unitId || null,
        type: 'pcmso'
      }
    });

  } catch (error) {
    console.error('❌ [PCMSO ALERTS] Erro ao calcular estatísticas:', error);
    next(error);
  }
};

// 🆕 Get PCMSO schedule by period (similar to EPI planning)
exports.getPCMSOScheduleByPeriod = async (req, res, next) => {
  try {
    const { startDate, endDate, unitId } = req.query;
    const userId = req.user.id;

    console.log('📅 [PCMSO SCHEDULE] Buscando cronograma de PCMSO por período:', {
      userId, startDate, endDate, unitId
    });

    // Validação de parâmetros obrigatórios
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Data de início e fim são obrigatórias'
      });
    }

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: userId }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Get PCMSO schedule for the period
    const schedule = await PCMSOAlertService.getPCMSOScheduleByPeriod(
      company.id,
      new Date(startDate),
      new Date(endDate),
      unitId
    );

    // Processar dados para resumo
    const summary = {
      totalEvents: schedule.length,
      uniquePCMSOs: new Set(schedule.map(s => s.pcmsoId)).size,
      eventTypes: new Set(schedule.map(s => s.tipoEvento)).size,
      byUnit: {}
    };

    // Agrupar por unidade
    schedule.forEach(event => {
      const unitName = event.unitName || 'sem_unidade';
      if (!summary.byUnit[unitName]) {
        summary.byUnit[unitName] = 0;
      }
      summary.byUnit[unitName]++;
    });

    return res.status(200).json({
      success: true,
      data: {
        summary,
        schedule,
        byDate: this.groupScheduleByDate(schedule)
      },
      filters: {
        startDate,
        endDate,
        unitId: unitId || null
      },
      count: schedule.length
    });

  } catch (error) {
    console.error('❌ [PCMSO SCHEDULE] Erro ao buscar cronograma:', error);
    next(error);
  }
};

// 🆕 Get pending Training alerts specifically
exports.getPendingTrainingAlerts = async (req, res, next) => {
  try {
    const { unitId } = req.query;
    const userId = req.user.id;

    console.log('🔍 [TRAINING ALERTS] Buscando alertas pendentes de treinamento:', { userId, unitId });

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: userId }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Get pending Training alerts
    const trainingAlerts = await TrainingAlertService.getPendingTrainingAlerts(company.id, unitId);

    return res.status(200).json({
      success: true,
      count: trainingAlerts.length,
      data: trainingAlerts,
      filters: {
        unitId: unitId || null,
        type: 'training'
      }
    });

  } catch (error) {
    console.error('❌ [TRAINING ALERTS] Erro ao buscar alertas:', error);
    next(error);
  }
};

// 🆕 Get Training alert statistics
exports.getTrainingAlertStats = async (req, res, next) => {
  try {
    const { unitId } = req.query;
    const userId = req.user.id;

    console.log('📊 [TRAINING ALERTS] Buscando estatísticas de alertas de treinamento:', { userId, unitId });

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: userId }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Get Training alert statistics
    const stats = await TrainingAlertService.getTrainingAlertStats(company.id);

    return res.status(200).json({
      success: true,
      data: stats,
      filters: {
        unitId: unitId || null,
        type: 'training'
      }
    });

  } catch (error) {
    console.error('❌ [TRAINING ALERTS] Erro ao calcular estatísticas:', error);
    next(error);
  }
};

// 🆕 Generate ASO schedule PDF report
exports.generateASOSchedulePDF = async (req, res, next) => {
  try {
    const { startDate, endDate, unitId } = req.query;
    const userId = req.user.id;

    console.log('📄 [ASO REPORT] Gerando PDF do cronograma de ASO...');
    console.log('🔍 Parâmetros recebidos:', { startDate, endDate, unitId, userId });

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

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: userId }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Buscar dados do cronograma de ASO
    console.log('🔍 Buscando dados do cronograma de ASO...');
    const asoData = await ASOReportService.getASOScheduleByPeriod(company.id, startDate, endDate, unitId);
    console.log('📊 Dados encontrados:', {
      hasData: !!asoData,
      totalExams: asoData?.summary?.totalExams || 0,
      uniqueEmployees: asoData?.summary?.uniqueEmployees || 0
    });

    if (!asoData || !asoData.allASOs || asoData.allASOs.length === 0) {
      console.log('❌ Nenhum exame ASO encontrado');
      return res.status(404).json({
        success: false,
        message: 'Nenhum exame ASO encontrado para o período selecionado'
      });
    }

    // Gerar PDF usando o serviço
    console.log('📄 Iniciando geração do PDF...');
    const pdfBuffer = await ASOReportService.generateASOSchedulePDF(asoData, {
      startDate,
      endDate,
      unitId
    });
    console.log('✅ PDF gerado com sucesso, tamanho:', pdfBuffer.length, 'bytes');

    // Configurar headers para download
    const fileName = `cronograma_aso_${startDate}_${endDate}_${Date.now()}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'no-cache');

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'ASO_SCHEDULE_PDF_GENERATE',
      resourceType: 'REPORT',
      resourceId: null,
      resourceName: `Cronograma ASO PDF - ${startDate} a ${endDate}`,
      description: `PDF do cronograma de exames ASO gerado para período ${startDate} a ${endDate}`,
      newValues: {
        startDate,
        endDate,
        unitId,
        fileName,
        totalExams: asoData.summary.totalExams,
        uniqueEmployees: asoData.summary.uniqueEmployees
      },
      req
    });

    console.log(`✅ PDF do cronograma ASO gerado com sucesso: ${fileName}`);

    // Enviar PDF como binário
    return res.end(pdfBuffer, 'binary');

  } catch (error) {
    console.error('❌ Erro ao gerar PDF do cronograma ASO:', error);
    next(error);
  }
};

// 🆕 Generate PGR schedule PDF report
exports.generatePGRSchedulePDF = async (req, res, next) => {
  try {
    const { startDate, endDate, unitId } = req.query;
    const userId = req.user.id;

    console.log('📄 [PGR REPORT] Gerando PDF do cronograma de PGR...');
    console.log('🔍 Parâmetros recebidos:', { startDate, endDate, unitId, userId });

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

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: userId }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Buscar dados do cronograma de PGR
    console.log('🔍 Buscando dados do cronograma de PGR...');
    const pgrData = await PGRReportService.getPGRScheduleByPeriod(company.id, startDate, endDate, unitId);
    console.log('📊 Dados encontrados:', {
      hasData: !!pgrData,
      totalPrograms: pgrData?.summary?.totalPrograms || 0,
      uniqueUnits: pgrData?.summary?.uniqueUnits || 0
    });

    if (!pgrData || !pgrData.allPGRs || pgrData.allPGRs.length === 0) {
      console.log('❌ Nenhum programa PGR encontrado');
      return res.status(404).json({
        success: false,
        message: 'Nenhum programa PGR encontrado para o período selecionado'
      });
    }

    // Gerar PDF usando o serviço
    console.log('📄 Iniciando geração do PDF...');
    const pdfBuffer = await PGRReportService.generatePGRSchedulePDF(pgrData, {
      startDate,
      endDate,
      unitId
    });
    console.log('✅ PDF gerado com sucesso, tamanho:', pdfBuffer.length, 'bytes');

    // Configurar headers para download
    const fileName = `cronograma_pgr_${startDate}_${endDate}_${Date.now()}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'no-cache');

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'PGR_SCHEDULE_PDF_GENERATE',
      resourceType: 'REPORT',
      resourceId: null,
      resourceName: `Cronograma PGR PDF - ${startDate} a ${endDate}`,
      description: `PDF do cronograma de programas PGR gerado para período ${startDate} a ${endDate}`,
      newValues: {
        startDate,
        endDate,
        unitId,
        fileName,
        totalPrograms: pgrData.summary.totalPrograms,
        uniqueUnits: pgrData.summary.uniqueUnits
      },
      req
    });

    console.log(`✅ PDF do cronograma PGR gerado com sucesso: ${fileName}`);

    // Enviar PDF como binário
    return res.end(pdfBuffer, 'binary');

  } catch (error) {
    console.error('❌ Erro ao gerar PDF do cronograma PGR:', error);
    next(error);
  }
};

// 🆕 Generate PCMSO schedule PDF report
exports.generatePCMSOSchedulePDF = async (req, res, next) => {
  try {
    const { startDate, endDate, unitId } = req.query;
    const userId = req.user.id;

    console.log('📄 [PCMSO REPORT] Gerando PDF do cronograma de PCMSO...');
    console.log('🔍 Parâmetros recebidos:', { startDate, endDate, unitId, userId });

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

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: userId }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Buscar dados do cronograma de PCMSO
    console.log('🔍 Buscando dados do cronograma de PCMSO...');
    const pcmsoData = await PCMSOReportService.getPCMSOScheduleByPeriod(company.id, startDate, endDate, unitId);
    console.log('📊 Dados encontrados:', {
      hasData: !!pcmsoData,
      totalPrograms: pcmsoData?.summary?.totalPrograms || 0,
      uniqueUnits: pcmsoData?.summary?.uniqueUnits || 0
    });

    if (!pcmsoData || !pcmsoData.allPCMSOs || pcmsoData.allPCMSOs.length === 0) {
      console.log('❌ Nenhum programa PCMSO encontrado');
      return res.status(404).json({
        success: false,
        message: 'Nenhum programa PCMSO encontrado para o período selecionado'
      });
    }

    // Gerar PDF usando o serviço
    console.log('📄 Iniciando geração do PDF...');
    const pdfBuffer = await PCMSOReportService.generatePCMSOSchedulePDF(pcmsoData, {
      startDate,
      endDate,
      unitId
    });
    console.log('✅ PDF gerado com sucesso, tamanho:', pdfBuffer.length, 'bytes');

    // Configurar headers para download
    const fileName = `cronograma_pcmso_${startDate}_${endDate}_${Date.now()}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'no-cache');

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'PCMSO_SCHEDULE_PDF_GENERATE',
      resourceType: 'REPORT',
      resourceId: null,
      resourceName: `Cronograma PCMSO PDF - ${startDate} a ${endDate}`,
      description: `PDF do cronograma de programas PCMSO gerado para período ${startDate} a ${endDate}`,
      newValues: {
        startDate,
        endDate,
        unitId,
        fileName,
        totalPrograms: pcmsoData.summary.totalPrograms,
        uniqueUnits: pcmsoData.summary.uniqueUnits
      },
      req
    });

    console.log(`✅ PDF do cronograma PCMSO gerado com sucesso: ${fileName}`);

    // Enviar PDF como binário
    return res.end(pdfBuffer, 'binary');

  } catch (error) {
    console.error('❌ Erro ao gerar PDF do cronograma PCMSO:', error);
    next(error);
  }
};

// 🆕 Get Training schedule by period (similar to EPI planning)
exports.getTrainingScheduleByPeriod = async (req, res, next) => {
  try {
    const { startDate, endDate, unitId } = req.query;
    const userId = req.user.id;

    console.log('📅 [TRAINING SCHEDULE] Buscando cronograma de treinamentos por período:', {
      userId, startDate, endDate, unitId
    });

    // Validação de parâmetros obrigatórios
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Data de início e fim são obrigatórias'
      });
    }

    // Find the company associated with the current user
    const company = await Company.findOne({
      where: { UserId: userId }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No company found for this user'
      });
    }

    // Buscar dados do cronograma de treinamentos
    console.log('🔍 Buscando dados do cronograma de treinamentos...');
    let trainingData = [];

    try {
      trainingData = await TrainingReportService.getTrainingScheduleByPeriod({
        companyId: company.id,
        startDate,
        endDate,
        unitId: unitId || null
      });
    } catch (serviceError) {
      console.warn('⚠️ [TRAINING SCHEDULE] Erro no serviço, retornando array vazio:', serviceError.message);
      trainingData = []; // Retorna array vazio em vez de erro
    }

    console.log('📊 Dados encontrados:', {
      hasData: !!trainingData,
      totalTrainings: trainingData?.length || 0
    });

    // Processar dados para o formato esperado pelo frontend
    const processedData = exports.processTrainingScheduleData(trainingData);

    return res.status(200).json({
      success: true,
      data: processedData,
      filters: {
        startDate,
        endDate,
        unitId: unitId || null
      },
      count: trainingData?.length || 0
    });

  } catch (error) {
    console.error('❌ [TRAINING SCHEDULE] Erro ao buscar cronograma:', error);
    next(error);
  }
};

// Helper function to process training schedule data
exports.processTrainingScheduleData = (trainingDeliveries) => {
  if (!trainingDeliveries || trainingDeliveries.length === 0) {
    return {
      summary: {
        totalTrainings: 0,
        uniqueEmployees: 0,
        trainingTypes: 0
      },
      byDate: []
    };
  }

  // Calcular estatísticas
  const uniqueEmployees = new Set(trainingDeliveries.map(t => t.employee?.id)).size;
  const trainingTypes = new Set(trainingDeliveries.map(t => t.training?.name)).size;

  // Agrupar por data
  const grouped = {};

  trainingDeliveries.forEach(delivery => {
    const dateKey = new Date(delivery.expirationDate).toISOString().split('T')[0];

    if (!grouped[dateKey]) {
      grouped[dateKey] = {
        date: dateKey,
        trainings: []
      };
    }

    grouped[dateKey].trainings.push({
      employeeName: delivery.employee?.name || 'N/A',
      employeeMatricula: delivery.employee?.matricula || 'N/A',
      sector: delivery.employee?.setor || 'N/A',
      unitName: delivery.employee?.unit?.name || 'N/A',
      trainingType: delivery.training?.name || 'N/A',
      expirationDate: delivery.expirationDate
    });
  });

  const byDate = Object.values(grouped).sort((a, b) => new Date(a.date) - new Date(b.date));

  return {
    summary: {
      totalTrainings: trainingDeliveries.length,
      uniqueEmployees,
      trainingTypes
    },
    byDate
  };
};

// Gerar PDF de cronograma de Treinamentos
exports.generateTrainingSchedulePDF = async (req, res, next) => {
  try {
    const { startDate, endDate, unitId } = req.query;

    // Validar parâmetros obrigatórios
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Parâmetros startDate e endDate são obrigatórios'
      });
    }

    // Validar formato das datas
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Formato de data inválido. Use YYYY-MM-DD'
      });
    }

    if (start > end) {
      return res.status(400).json({
        success: false,
        message: 'Data de início deve ser anterior à data de fim'
      });
    }

    // Buscar empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para o usuário'
      });
    }

    console.log(`📊 Gerando PDF de cronograma de Treinamentos para empresa ${company.name}`);

    // Gerar PDF
    const pdfBuffer = await TrainingReportService.generateTrainingSchedulePDF({
      companyId: company.id,
      startDate,
      endDate,
      unitId: unitId || null
    });

    // Configurar headers para download
    const filename = `cronograma_treinamentos_${startDate}_${endDate}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);

    // Enviar PDF
    res.send(pdfBuffer);

    // Log de auditoria
    await AuditService.log({
      userId: req.user.id,
      action: 'GENERATE_TRAINING_SCHEDULE_PDF',
      resource: 'TRAINING_SCHEDULE',
      details: {
        startDate,
        endDate,
        unitId,
        companyId: company.id,
        filename
      }
    });

    console.log(`✅ PDF de cronograma de Treinamentos gerado: ${filename}`);

  } catch (error) {
    console.error('❌ Erro ao gerar PDF de cronograma de Treinamentos:', error);
    next(error);
  }
};