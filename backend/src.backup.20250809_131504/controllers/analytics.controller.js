const analyticsService = require('../services/analyticsService');
const exportService = require('../services/exportService');
const AuditService = require('../services/auditService');
const { Company, Employee, Equipment, EquipmentDelivery, DigitalConfirmation } = require('../models');
const path = require('path');

/**
 * Obter métricas gerais de confirmações
 */
exports.getConfirmationMetrics = async (req, res, next) => {
  try {
    const { period = 30, unitId } = req.query;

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

    const metrics = await analyticsService.getConfirmationMetrics(
      company.id,
      unitId,
      parseInt(period)
    );

    return res.status(200).json({
      success: true,
      data: metrics
    });
  } catch (error) {
    console.error('❌ Erro ao obter métricas de confirmações:', error);
    next(error);
  }
};

/**
 * Obter tendências de confirmações
 */
exports.getConfirmationTrends = async (req, res, next) => {
  try {
    const { period = 30, unitId } = req.query;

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

    const trends = await analyticsService.getConfirmationTrends(
      company.id,
      unitId,
      parseInt(period)
    );

    return res.status(200).json({
      success: true,
      data: trends
    });
  } catch (error) {
    console.error('❌ Erro ao obter tendências:', error);
    next(error);
  }
};

/**
 * Obter análise por tipo de confirmação
 */
exports.getConfirmationsByType = async (req, res, next) => {
  try {
    const { period = 30, unitId } = req.query;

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

    const typeAnalysis = await analyticsService.getConfirmationsByType(
      company.id,
      unitId,
      parseInt(period)
    );

    return res.status(200).json({
      success: true,
      data: typeAnalysis
    });
  } catch (error) {
    console.error('❌ Erro ao obter análise por tipo:', error);
    next(error);
  }
};

/**
 * Obter top funcionários por confirmações
 */
exports.getTopEmployees = async (req, res, next) => {
  try {
    const { period = 30, unitId, limit = 10 } = req.query;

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

    const topEmployees = await analyticsService.getTopEmployeesByConfirmations(
      company.id,
      unitId,
      parseInt(period),
      parseInt(limit)
    );

    return res.status(200).json({
      success: true,
      data: topEmployees
    });
  } catch (error) {
    console.error('❌ Erro ao obter top funcionários:', error);
    next(error);
  }
};

/**
 * Obter métricas de performance do sistema
 */
exports.getSystemPerformance = async (req, res, next) => {
  try {
    const { period = 30, unitId } = req.query;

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

    const performance = await analyticsService.getSystemPerformanceMetrics(
      company.id,
      unitId,
      parseInt(period)
    );

    return res.status(200).json({
      success: true,
      data: performance
    });
  } catch (error) {
    console.error('❌ Erro ao obter métricas de performance:', error);
    next(error);
  }
};

/**
 * Obter dashboard consolidado de analytics
 */
exports.getDashboardAnalytics = async (req, res, next) => {
  try {
    const { period = 30, unitId } = req.query;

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

    console.log(`🔍 DEBUG: Buscando analytics para companyId=${company.id}, unitId=${unitId}, period=${period}`);

    // Verificar se há dados no banco
    const [employeeCount, equipmentCount, deliveryCount, confirmationCount] = await Promise.all([
      Employee.count({ where: { CompanyId: company.id } }),
      Equipment.count({ where: { CompanyId: company.id } }),
      EquipmentDelivery.count({
        include: [{
          model: Employee,
          where: { CompanyId: company.id },
          required: true,
          attributes: []
        }]
      }),
      DigitalConfirmation.count({ where: { CompanyId: company.id } })
    ]);

    console.log(`📊 DEBUG: Dados encontrados - Funcionários: ${employeeCount}, EPIs: ${equipmentCount}, Entregas: ${deliveryCount}, Confirmações: ${confirmationCount}`);

    const analytics = await analyticsService.getDashboardAnalytics(
      company.id,
      unitId,
      parseInt(period)
    );

    console.log(`📊 DEBUG: Analytics retornados:`, JSON.stringify(analytics, null, 2));

    return res.status(200).json({
      success: true,
      data: analytics,
      debug: {
        employeeCount,
        equipmentCount,
        deliveryCount,
        confirmationCount
      }
    });
  } catch (error) {
    console.error('❌ Erro ao obter dashboard de analytics:', error);
    next(error);
  }
};

/**
 * Obter relatório detalhado para exportação
 */
exports.getDetailedReport = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem gerar relatórios detalhados.'
      });
    }

    const { 
      period = 30, 
      unitId, 
      includeEmployeeDetails = false,
      includeSystemMetrics = true 
    } = req.query;
    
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

    // Carregar todos os dados necessários
    const [
      metrics,
      trends,
      typeAnalysis,
      topEmployees,
      performance
    ] = await Promise.all([
      analyticsService.getConfirmationMetrics(company.id, unitId, parseInt(period)),
      analyticsService.getConfirmationTrends(company.id, unitId, parseInt(period)),
      analyticsService.getConfirmationsByType(company.id, unitId, parseInt(period)),
      analyticsService.getTopEmployeesByConfirmations(company.id, unitId, parseInt(period), 20),
      includeSystemMetrics ? analyticsService.getSystemPerformanceMetrics(company.id, unitId, parseInt(period)) : null
    ]);

    const report = {
      metadata: {
        generatedAt: new Date(),
        period: parseInt(period),
        unitId,
        companyId: company.id,
        generatedBy: req.user.email
      },
      summary: {
        totalConfirmations: metrics.total,
        confirmationRate: metrics.confirmationRate,
        averageResponseTime: metrics.averageConfirmationTime,
        systemHealth: performance?.systemHealth
      },
      metrics,
      trends,
      typeAnalysis,
      topEmployees: includeEmployeeDetails ? topEmployees : topEmployees.slice(0, 10),
      performance: includeSystemMetrics ? performance : null
    };

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'GENERATE_ANALYTICS_REPORT',
      resourceType: 'REPORT',
      description: `Relatório de analytics gerado para período de ${period} dias`,
      newValues: { period, unitId, includeEmployeeDetails, includeSystemMetrics },
      req,
      success: true
    });

    return res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('❌ Erro ao gerar relatório detalhado:', error);
    
    // Log de auditoria para falha
    try {
      await AuditService.log({
        user: req.user,
        action: 'GENERATE_ANALYTICS_REPORT',
        resourceType: 'REPORT',
        description: 'Falha ao gerar relatório de analytics',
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
 * Obter comparativo entre períodos
 */
exports.getPeriodComparison = async (req, res, next) => {
  try {
    const { 
      currentPeriod = 30, 
      previousPeriod = 30, 
      unitId 
    } = req.query;
    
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

    // Carregar métricas para ambos os períodos
    const [currentMetrics, previousMetrics] = await Promise.all([
      analyticsService.getConfirmationMetrics(company.id, unitId, parseInt(currentPeriod)),
      analyticsService.getConfirmationMetrics(company.id, unitId, parseInt(previousPeriod))
    ]);

    // Calcular variações percentuais
    const comparison = {
      current: currentMetrics,
      previous: previousMetrics,
      changes: {
        totalConfirmations: exports.calculatePercentageChange(
          currentMetrics.total,
          previousMetrics.total
        ),
        confirmationRate: exports.calculatePercentageChange(
          currentMetrics.confirmationRate,
          previousMetrics.confirmationRate
        ),
        averageResponseTime: exports.calculatePercentageChange(
          currentMetrics.averageConfirmationTime,
          previousMetrics.averageConfirmationTime,
          true // inverter para que menor tempo seja positivo
        )
      }
    };

    return res.status(200).json({
      success: true,
      data: comparison
    });
  } catch (error) {
    console.error('❌ Erro ao obter comparativo de períodos:', error);
    next(error);
  }
};

/**
 * Calcular mudança percentual
 */
exports.calculatePercentageChange = (current, previous, invert = false) => {
  if (previous === 0) {
    return current > 0 ? 100 : 0;
  }
  
  let change = ((current - previous) / previous) * 100;
  
  if (invert) {
    change = -change; // Para métricas onde menor é melhor
  }
  
  return {
    value: Math.round(change * 100) / 100, // 2 casas decimais
    trend: change > 0 ? 'up' : change < 0 ? 'down' : 'stable',
    isPositive: change > 0,
    isNegative: change < 0
  };
};

/**
 * Obter insights automáticos
 */
exports.getAutomatedInsights = async (req, res, next) => {
  try {
    const { period = 30, unitId } = req.query;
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

    const [metrics, typeAnalysis, performance] = await Promise.all([
      analyticsService.getConfirmationMetrics(company.id, unitId, parseInt(period)),
      analyticsService.getConfirmationsByType(company.id, unitId, parseInt(period)),
      analyticsService.getSystemPerformanceMetrics(company.id, unitId, parseInt(period))
    ]);

    const insights = [];

    // Insight sobre taxa de confirmação
    if (metrics.confirmationRate < 70) {
      insights.push({
        type: 'warning',
        title: 'Taxa de Confirmação Baixa',
        description: `A taxa de confirmação está em ${metrics.confirmationRate}%, abaixo do ideal (>80%)`,
        recommendation: 'Considere revisar os templates de email e implementar lembretes automáticos',
        priority: 'high'
      });
    } else if (metrics.confirmationRate > 90) {
      insights.push({
        type: 'success',
        title: 'Excelente Taxa de Confirmação',
        description: `Taxa de confirmação de ${metrics.confirmationRate}% está acima da média`,
        recommendation: 'Continue mantendo as boas práticas atuais',
        priority: 'low'
      });
    }

    // Insight sobre tempo de resposta
    if (metrics.averageConfirmationTime > 48) {
      insights.push({
        type: 'warning',
        title: 'Tempo de Resposta Alto',
        description: `Tempo médio de ${metrics.averageConfirmationTime}h para confirmação`,
        recommendation: 'Implemente lembretes mais frequentes e simplifique o processo',
        priority: 'medium'
      });
    }

    // Insight sobre tipos de confirmação
    const epiType = typeAnalysis.find(t => t.type === 'EPI');
    const trainingType = typeAnalysis.find(t => t.type === 'TRAINING');
    
    if (epiType && trainingType) {
      if (Math.abs(epiType.confirmationRate - trainingType.confirmationRate) > 20) {
        const betterType = epiType.confirmationRate > trainingType.confirmationRate ? 'EPI' : 'TRAINING';
        const worseType = epiType.confirmationRate < trainingType.confirmationRate ? 'EPI' : 'TRAINING';
        
        insights.push({
          type: 'info',
          title: 'Diferença Entre Tipos',
          description: `Confirmações de ${betterType} têm taxa ${Math.abs(epiType.confirmationRate - trainingType.confirmationRate)}% maior que ${worseType}`,
          recommendation: `Analise o processo de confirmação de ${worseType} para identificar melhorias`,
          priority: 'medium'
        });
      }
    }

    // Insight sobre saúde do sistema
    if (performance.systemHealth.score < 80) {
      insights.push({
        type: 'error',
        title: 'Saúde do Sistema Comprometida',
        description: `Score de saúde do sistema: ${performance.systemHealth.score}/100`,
        recommendation: 'Verifique configurações de email e conectividade',
        priority: 'high'
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        insights,
        generatedAt: new Date(),
        basedOnPeriod: parseInt(period)
      }
    });
  } catch (error) {
    console.error('❌ Erro ao gerar insights:', error);
    next(error);
  }
};

/**
 * Exportar relatório em Excel
 */
exports.exportToExcel = async (req, res, next) => {
  try {
    console.log('📊 Requisição de exportação Excel recebida');
    console.log('👤 Usuário:', req.user?.email, 'Tipo:', req.user?.type);

    // Verificar se é admin ou master - permitindo também usuários comuns temporariamente
    if (req.user.type !== 'admin' && req.user.type !== 'master' && req.user.type !== 'common') {
      console.log('❌ Acesso negado - usuário não tem permissão');
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Você não tem permissão para exportar relatórios.'
      });
    }

    console.log('✅ Usuário autorizado para exportação');

    const { period = 30, unitId, type = 'analytics', format = 'excel' } = req.query;
    console.log('📊 Parâmetros recebidos:', { period, unitId, type, format });

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    console.log('🏢 Empresa encontrada:', company ? { id: company.id, name: company.name } : 'Não encontrada');

    if (!company) {
      console.log('❌ Empresa não encontrada para o usuário:', req.user.id);
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    console.log('📊 Iniciando geração do arquivo Excel...');
    console.log('📊 Tipo de relatório:', type);

    let result;

    // Gerar arquivo Excel baseado no tipo
    if (type === 'sectors') {
      console.log('📊 Gerando relatório específico de setores...');
      result = await exportService.exportSectorsToExcel(company.id, unitId, parseInt(period));
    } else if (type === 'confirmations') {
      console.log('📊 Gerando relatório específico de confirmações...');
      result = await exportService.exportConfirmationsToExcel(company.id, unitId, parseInt(period));
    } else if (type === 'employees') {
      console.log('📊 Gerando relatório específico de funcionários...');
      const { searchTerm = '', filterBy = 'all', sortBy = 'engagement' } = req.query;
      result = await exportService.exportEmployeesToExcel(company.id, unitId, searchTerm, filterBy, sortBy);
    } else if (type === 'trends') {
      console.log('📊 Gerando relatório específico de tendências...');
      result = await exportService.exportTrendsToExcel(company.id, unitId, parseInt(period));
    } else {
      console.log('📊 Gerando relatório padrão de analytics...');
      result = await exportService.exportToExcel(company.id, unitId, parseInt(period));
    }

    console.log('✅ Arquivo Excel gerado:', result.filename);

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'EXPORT_ANALYTICS_EXCEL',
      resourceType: 'REPORT',
      description: `Relatório Excel exportado para período de ${period} dias`,
      newValues: { period, unitId, filename: result.filename },
      req,
      success: true
    });

    // Enviar arquivo
    res.download(result.filepath, result.filename, (err) => {
      if (err) {
        console.error('Erro ao enviar arquivo:', err);
      }
      // Limpar arquivo após download
      setTimeout(() => {
        try {
          require('fs').unlinkSync(result.filepath);
        } catch (cleanupError) {
          console.error('Erro ao limpar arquivo:', cleanupError);
        }
      }, 5000);
    });
  } catch (error) {
    console.error('❌ Erro ao exportar Excel:', error);

    // Log de auditoria para falha
    try {
      await AuditService.log({
        user: req.user,
        action: 'EXPORT_ANALYTICS_EXCEL',
        resourceType: 'REPORT',
        description: 'Falha ao exportar relatório Excel',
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
 * Exportar relatório em CSV
 */
exports.exportToCSV = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const { unitId, period = 30 } = req.query;

    // Buscar empresa do usuário
    const company = await Company.findByPk(req.user.Company?.id);
    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    // Gerar arquivo CSV
    const result = await exportService.exportToCSV(company.id, unitId, parseInt(period));

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'EXPORT_ANALYTICS_CSV',
      resourceType: 'REPORT',
      description: `Relatório CSV exportado para período de ${period} dias`,
      newValues: { period, unitId, filename: result.filename },
      req,
      success: true
    });

    // Enviar arquivo
    res.download(result.filepath, result.filename, (err) => {
      if (err) {
        console.error('Erro ao enviar arquivo CSV:', err);
      }

      // Limpar arquivo após 5 segundos
      setTimeout(() => {
        try {
          fs.unlinkSync(result.filepath);
        } catch (cleanupError) {
          console.error('Erro ao limpar arquivo:', cleanupError);
        }
      }, 5000);
    });
  } catch (error) {
    console.error('❌ Erro ao exportar CSV:', error);

    // Log de auditoria para falha
    try {
      await AuditService.log({
        user: req.user,
        action: 'EXPORT_ANALYTICS_CSV',
        resourceType: 'REPORT',
        description: 'Falha ao exportar relatório CSV',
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
 * Exportar relatório em PDF
 */
exports.exportToPDF = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem exportar relatórios.'
      });
    }

    const { period = 30, unitId } = req.query;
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

    // Gerar arquivo PDF
    const result = await exportService.exportToPDF(company.id, unitId, parseInt(period));

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'EXPORT_ANALYTICS_PDF',
      resourceType: 'REPORT',
      description: `Relatório PDF exportado para período de ${period} dias`,
      newValues: { period, unitId, filename: result.filename },
      req,
      success: true
    });

    // Enviar arquivo
    res.download(result.filepath, result.filename, (err) => {
      if (err) {
        console.error('Erro ao enviar arquivo:', err);
      }
      // Limpar arquivo após download
      setTimeout(() => {
        try {
          require('fs').unlinkSync(result.filepath);
        } catch (cleanupError) {
          console.error('Erro ao limpar arquivo:', cleanupError);
        }
      }, 5000);
    });
  } catch (error) {
    console.error('❌ Erro ao exportar PDF:', error);

    // Log de auditoria para falha
    try {
      await AuditService.log({
        user: req.user,
        action: 'EXPORT_ANALYTICS_PDF',
        resourceType: 'REPORT',
        description: 'Falha ao exportar relatório PDF',
        req,
        success: false
      });
    } catch (auditError) {
      console.error('Erro no log de auditoria:', auditError);
    }

    next(error);
  }
};
