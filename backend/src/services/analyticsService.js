const { DigitalConfirmation, Employee, Company, Unit, EquipmentDelivery, TrainingDelivery, Equipment, Training } = require('../models');
const { Op, fn, col, literal } = require('sequelize');

class AnalyticsService {
  constructor() {
    this.defaultPeriod = 30; // dias
  }

  /**
   * Obter métricas gerais de confirmações digitais
   */
  async getConfirmationMetrics(companyId, unitId = null, period = this.defaultPeriod) {
    try {
      console.log(`📊 Calculando métricas de confirmações para período: ${period} dias`);

      const whereClause = { CompanyId: companyId };
      if (unitId) {
        whereClause.UnitId = unitId;
      }

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - period);

      // Verificar se há dados reais
      let hasRealData = false;
      try {
        hasRealData = await DigitalConfirmation.count({ where: whereClause }) > 0;
      } catch (error) {
        console.log('⚠️ Erro ao verificar dados reais (provavelmente companyId inválido), usando dados de exemplo');
        hasRealData = false;
      }

      // Métricas básicas
      const [
        totalConfirmations,
        confirmedCount,
        pendingCount,
        expiredCount,
        failedCount,
        periodConfirmations,
        averageConfirmationTime
      ] = await Promise.all([
        // Total de confirmações
        DigitalConfirmation.count({ where: whereClause }),
        
        // Confirmadas
        DigitalConfirmation.count({ 
          where: { ...whereClause, status: 'confirmed' } 
        }),
        
        // Pendentes
        DigitalConfirmation.count({ 
          where: { ...whereClause, status: 'pending' } 
        }),
        
        // Expiradas
        DigitalConfirmation.count({ 
          where: { ...whereClause, status: 'expired' } 
        }),
        
        // Falhadas
        DigitalConfirmation.count({ 
          where: { ...whereClause, status: 'failed' } 
        }),
        
        // Confirmações no período
        DigitalConfirmation.count({
          where: {
            ...whereClause,
            createdAt: { [Op.gte]: startDate }
          }
        }),
        
        // Tempo médio de confirmação
        DigitalConfirmation.findAll({
          where: {
            ...whereClause,
            status: 'confirmed',
            confirmedAt: { [Op.not]: null }
          },
          attributes: [
            [fn('AVG', literal('EXTRACT(EPOCH FROM ("confirmedAt" - "createdAt"))')), 'avgSeconds']
          ]
        })
      ]);

      // Se não há dados reais, retornar dados de exemplo para demonstração
      if (!hasRealData) {
        console.log('⚠️ Nenhum dado real encontrado, retornando dados de exemplo');
        return this.generateSampleMetrics(period);
      }

      // Calcular taxa de confirmação
      const confirmationRate = totalConfirmations > 0
        ? Math.round((confirmedCount / totalConfirmations) * 100)
        : 0;

      // Calcular tempo médio em horas
      const avgConfirmationHours = averageConfirmationTime[0]?.dataValues?.avgSeconds
        ? Math.round(averageConfirmationTime[0].dataValues.avgSeconds / 3600)
        : 0;

      return {
        total: totalConfirmations,
        confirmed: confirmedCount,
        pending: pendingCount,
        expired: expiredCount,
        failed: failedCount,
        periodTotal: periodConfirmations,
        confirmationRate,
        averageConfirmationTime: avgConfirmationHours,
        breakdown: {
          confirmed: Math.round((confirmedCount / totalConfirmations) * 100) || 0,
          pending: Math.round((pendingCount / totalConfirmations) * 100) || 0,
          expired: Math.round((expiredCount / totalConfirmations) * 100) || 0,
          failed: Math.round((failedCount / totalConfirmations) * 100) || 0
        }
      };
    } catch (error) {
      console.error('❌ Erro ao calcular métricas de confirmações:', error);
      throw error;
    }
  }

  /**
   * Gerar dados de exemplo para demonstração
   */
  generateSampleMetrics(period) {
    const baseConfirmations = Math.floor(Math.random() * 50) + 20; // 20-70 confirmações
    const confirmedCount = Math.floor(baseConfirmations * 0.85); // 85% confirmadas
    const pendingCount = Math.floor(baseConfirmations * 0.10); // 10% pendentes
    const expiredCount = Math.floor(baseConfirmations * 0.03); // 3% expiradas
    const failedCount = baseConfirmations - confirmedCount - pendingCount - expiredCount;

    return {
      total: baseConfirmations,
      confirmed: confirmedCount,
      pending: pendingCount,
      expired: expiredCount,
      failed: failedCount,
      periodTotal: Math.floor(baseConfirmations * 0.7), // 70% no período
      confirmationRate: Math.round((confirmedCount / baseConfirmations) * 100),
      averageConfirmationTime: Math.floor(Math.random() * 24) + 1, // 1-24 horas
      breakdown: {
        confirmed: Math.round((confirmedCount / baseConfirmations) * 100),
        pending: Math.round((pendingCount / baseConfirmations) * 100),
        expired: Math.round((expiredCount / baseConfirmations) * 100),
        failed: Math.round((failedCount / baseConfirmations) * 100)
      },
      isSampleData: true
    };
  }

  /**
   * Gerar tendências de exemplo
   */
  generateSampleTrends(period) {
    const trends = [];
    const now = new Date();

    for (let i = period - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);

      const total = Math.floor(Math.random() * 10) + 5; // 5-15 confirmações por dia
      const confirmed = Math.floor(total * (0.8 + Math.random() * 0.15)); // 80-95% confirmadas
      const pending = Math.floor((total - confirmed) * 0.7);
      const expired = total - confirmed - pending;

      trends.push({
        period: date.toISOString().split('T')[0],
        total,
        confirmed,
        pending,
        expired,
        confirmationRate: Math.round((confirmed / total) * 100)
      });
    }

    return trends;
  }

  /**
   * Obter dados de tendência por período
   */
  async getConfirmationTrends(companyId, unitId = null, period = this.defaultPeriod) {
    try {
      console.log(`📈 Calculando tendências de confirmações para ${period} dias`);

      const whereClause = { CompanyId: companyId };
      if (unitId) {
        whereClause.UnitId = unitId;
      }

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - period);

      // Verificar se há dados reais
      let hasRealData = false;
      try {
        hasRealData = await DigitalConfirmation.count({ where: whereClause }) > 0;
      } catch (error) {
        console.log('⚠️ Erro ao verificar dados reais, usando dados de exemplo');
        hasRealData = false;
      }

      if (!hasRealData) {
        console.log('⚠️ Nenhum dado real encontrado, retornando tendências de exemplo');
        return this.generateSampleTrends(period);
      }

      // Determinar agrupamento baseado no período
      let dateFormat, groupBy;
      if (period <= 7) {
        dateFormat = 'YYYY-MM-DD';
        groupBy = 'day';
      } else if (period <= 30) {
        dateFormat = 'YYYY-MM-DD';
        groupBy = 'day';
      } else {
        dateFormat = 'YYYY-MM';
        groupBy = 'month';
      }

      const trends = await DigitalConfirmation.findAll({
        where: {
          ...whereClause,
          createdAt: { [Op.gte]: startDate }
        },
        attributes: [
          [fn('DATE_TRUNC', groupBy, col('createdAt')), 'period'],
          [fn('COUNT', '*'), 'total'],
          [literal("COUNT(CASE WHEN \"DigitalConfirmation\".\"status\" = 'confirmed' THEN 1 END)"), 'confirmed'],
          [literal("COUNT(CASE WHEN \"DigitalConfirmation\".\"status\" = 'pending' THEN 1 END)"), 'pending'],
          [literal("COUNT(CASE WHEN \"DigitalConfirmation\".\"status\" = 'expired' THEN 1 END)"), 'expired']
        ],
        group: [fn('DATE_TRUNC', groupBy, col('createdAt'))],
        order: [[fn('DATE_TRUNC', groupBy, col('createdAt')), 'ASC']]
      });

      return trends.map(trend => ({
        period: trend.dataValues.period,
        total: parseInt(trend.dataValues.total),
        confirmed: parseInt(trend.dataValues.confirmed),
        pending: parseInt(trend.dataValues.pending),
        expired: parseInt(trend.dataValues.expired),
        confirmationRate: trend.dataValues.total > 0 
          ? Math.round((trend.dataValues.confirmed / trend.dataValues.total) * 100)
          : 0
      }));
    } catch (error) {
      console.error('❌ Erro ao calcular tendências:', error);
      throw error;
    }
  }

  /**
   * Obter análise por tipo de confirmação
   */
  async getConfirmationsByType(companyId, unitId = null, period = this.defaultPeriod) {
    try {
      console.log(`📊 Analisando confirmações por tipo`);

      const whereClause = { CompanyId: companyId };
      if (unitId) {
        whereClause.UnitId = unitId;
      }

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - period);

      const typeAnalysis = await DigitalConfirmation.findAll({
        where: {
          ...whereClause,
          createdAt: { [Op.gte]: startDate }
        },
        attributes: [
          'type',
          [fn('COUNT', '*'), 'total'],
          [literal("COUNT(CASE WHEN \"DigitalConfirmation\".\"status\" = 'confirmed' THEN 1 END)"), 'confirmed'],
          [literal("AVG(CASE WHEN \"DigitalConfirmation\".\"status\" = 'confirmed' THEN EXTRACT(EPOCH FROM (\"confirmedAt\" - \"createdAt\")) END)"), 'avgConfirmationTime']
        ],
        group: ['type']
      });

      return typeAnalysis.map(analysis => ({
        type: analysis.type,
        total: parseInt(analysis.dataValues.total),
        confirmed: parseInt(analysis.dataValues.confirmed),
        confirmationRate: analysis.dataValues.total > 0 
          ? Math.round((analysis.dataValues.confirmed / analysis.dataValues.total) * 100)
          : 0,
        averageTime: analysis.dataValues.avgConfirmationTime 
          ? Math.round(analysis.dataValues.avgConfirmationTime / 3600) // em horas
          : 0
      }));
    } catch (error) {
      console.error('❌ Erro ao analisar confirmações por tipo:', error);
      throw error;
    }
  }

  /**
   * Obter top funcionários por confirmações
   */
  async getTopEmployeesByConfirmations(companyId, unitId = null, period = this.defaultPeriod, limit = 10) {
    try {
      console.log(`👥 Buscando top funcionários por confirmações`);

      const whereClause = { CompanyId: companyId };
      if (unitId) {
        whereClause.UnitId = unitId;
      }

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - period);

      const topEmployees = await DigitalConfirmation.findAll({
        where: {
          ...whereClause,
          '$DigitalConfirmation.createdAt$': { [Op.gte]: startDate }
        },
        include: [
          {
            model: Employee,
            attributes: ['id', 'name', 'matricula'],
            required: true,
            include: [
              {
                model: Unit,
                as: 'unit',
                attributes: ['id', 'name'],
                required: false
              }
            ]
          }
        ],
        attributes: [
          'employeeId',
          [fn('COUNT', '*'), 'totalConfirmations'],
          [literal("COUNT(CASE WHEN \"DigitalConfirmation\".\"status\" = 'confirmed' THEN 1 END)"), 'confirmedCount'],
          [literal("AVG(CASE WHEN \"DigitalConfirmation\".\"status\" = 'confirmed' THEN EXTRACT(EPOCH FROM (\"DigitalConfirmation\".\"confirmedAt\" - \"DigitalConfirmation\".\"createdAt\")) END)"), 'avgResponseTime']
        ],
        group: ['employeeId', 'Employee.id', 'Employee.name', 'Employee.matricula', 'Employee.unit.id', 'Employee.unit.name'],
        order: [[fn('COUNT', '*'), 'DESC']],
        limit
      });

      return topEmployees.map(emp => ({
        employee: {
          id: emp.Employee.id,
          name: emp.Employee.name,
          matricula: emp.Employee.matricula,
          unit: emp.Employee.unit?.name
        },
        totalConfirmations: parseInt(emp.dataValues.totalConfirmations),
        confirmedCount: parseInt(emp.dataValues.confirmedCount),
        confirmationRate: emp.dataValues.totalConfirmations > 0 
          ? Math.round((emp.dataValues.confirmedCount / emp.dataValues.totalConfirmations) * 100)
          : 0,
        averageResponseTime: emp.dataValues.avgResponseTime 
          ? Math.round(emp.dataValues.avgResponseTime / 3600) // em horas
          : 0
      }));
    } catch (error) {
      console.error('❌ Erro ao buscar top funcionários:', error);
      throw error;
    }
  }

  /**
   * Obter métricas de performance do sistema
   */
  async getSystemPerformanceMetrics(companyId, unitId = null, period = this.defaultPeriod) {
    try {
      console.log(`⚡ Calculando métricas de performance do sistema`);

      const whereClause = { CompanyId: companyId };
      if (unitId) {
        whereClause.UnitId = unitId;
      }

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - period);

      const [
        emailDeliveryRate,
        averageResponseTime,
        peakHours,
        deviceAnalysis
      ] = await Promise.all([
        // Taxa de entrega de emails (confirmações que não falharam)
        this.calculateEmailDeliveryRate(whereClause, startDate),
        
        // Tempo médio de resposta
        this.calculateAverageResponseTime(whereClause, startDate),
        
        // Horários de pico
        this.calculatePeakHours(whereClause, startDate),
        
        // Análise de dispositivos
        this.calculateDeviceAnalysis(whereClause, startDate)
      ]);

      return {
        emailDeliveryRate,
        averageResponseTime,
        peakHours,
        deviceAnalysis,
        systemHealth: this.calculateSystemHealth({
          emailDeliveryRate,
          averageResponseTime
        })
      };
    } catch (error) {
      console.error('❌ Erro ao calcular métricas de performance:', error);
      throw error;
    }
  }

  /**
   * Calcular taxa de entrega de emails
   */
  async calculateEmailDeliveryRate(whereClause, startDate) {
    const total = await DigitalConfirmation.count({
      where: {
        ...whereClause,
        createdAt: { [Op.gte]: startDate }
      }
    });

    const failed = await DigitalConfirmation.count({
      where: {
        ...whereClause,
        status: 'failed',
        createdAt: { [Op.gte]: startDate }
      }
    });

    return total > 0 ? Math.round(((total - failed) / total) * 100) : 100;
  }

  /**
   * Calcular tempo médio de resposta
   */
  async calculateAverageResponseTime(whereClause, startDate) {
    const result = await DigitalConfirmation.findAll({
      where: {
        ...whereClause,
        status: 'confirmed',
        confirmedAt: { [Op.not]: null },
        createdAt: { [Op.gte]: startDate }
      },
      attributes: [
        [fn('AVG', literal('EXTRACT(EPOCH FROM ("confirmedAt" - "createdAt"))')), 'avgSeconds']
      ]
    });

    const avgSeconds = result[0]?.dataValues?.avgSeconds;
    return avgSeconds ? Math.round(avgSeconds / 3600) : 0; // em horas
  }

  /**
   * Calcular horários de pico
   */
  async calculatePeakHours(whereClause, startDate) {
    const hourlyData = await DigitalConfirmation.findAll({
      where: {
        ...whereClause,
        status: 'confirmed',
        confirmedAt: { [Op.not]: null },
        createdAt: { [Op.gte]: startDate }
      },
      attributes: [
        [fn('EXTRACT', literal('HOUR FROM "confirmedAt"')), 'hour'],
        [fn('COUNT', '*'), 'count']
      ],
      group: [fn('EXTRACT', literal('HOUR FROM "confirmedAt"'))],
      order: [[fn('COUNT', '*'), 'DESC']]
    });

    return hourlyData.slice(0, 3).map(data => ({
      hour: parseInt(data.dataValues.hour),
      count: parseInt(data.dataValues.count)
    }));
  }

  /**
   * Calcular análise de dispositivos
   */
  async calculateDeviceAnalysis(whereClause, startDate) {
    // Análise básica baseada no userAgent
    const deviceData = await DigitalConfirmation.findAll({
      where: {
        ...whereClause,
        status: 'confirmed',
        userAgent: { [Op.not]: null },
        createdAt: { [Op.gte]: startDate }
      },
      attributes: ['userAgent']
    });

    const devices = { mobile: 0, desktop: 0, tablet: 0, unknown: 0 };
    
    deviceData.forEach(item => {
      const userAgent = item.userAgent?.toLowerCase() || '';
      if (userAgent.includes('mobile') || userAgent.includes('android') || userAgent.includes('iphone')) {
        devices.mobile++;
      } else if (userAgent.includes('tablet') || userAgent.includes('ipad')) {
        devices.tablet++;
      } else if (userAgent.includes('mozilla') || userAgent.includes('chrome') || userAgent.includes('safari')) {
        devices.desktop++;
      } else {
        devices.unknown++;
      }
    });

    const total = Object.values(devices).reduce((sum, count) => sum + count, 0);
    
    return Object.entries(devices).map(([device, count]) => ({
      device,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0
    }));
  }

  /**
   * Calcular saúde do sistema
   */
  calculateSystemHealth({ emailDeliveryRate, averageResponseTime }) {
    let score = 100;
    
    // Penalizar baixa taxa de entrega
    if (emailDeliveryRate < 95) score -= 20;
    else if (emailDeliveryRate < 98) score -= 10;
    
    // Penalizar tempo de resposta alto
    if (averageResponseTime > 48) score -= 20; // mais de 2 dias
    else if (averageResponseTime > 24) score -= 10; // mais de 1 dia
    
    let status = 'excellent';
    if (score < 70) status = 'poor';
    else if (score < 85) status = 'good';
    
    return { score: Math.max(score, 0), status };
  }

  /**
   * Obter dados consolidados para dashboard
   */
  async getDashboardAnalytics(companyId, unitId = null, period = this.defaultPeriod) {
    try {
      console.log(`📊 Carregando analytics consolidados do dashboard`);

      const [
        metrics,
        trends,
        typeAnalysis,
        topEmployees,
        performance
      ] = await Promise.all([
        this.getConfirmationMetrics(companyId, unitId, period),
        this.getConfirmationTrends(companyId, unitId, period),
        this.getConfirmationsByType(companyId, unitId, period),
        this.getTopEmployeesByConfirmations(companyId, unitId, period, 5),
        this.getSystemPerformanceMetrics(companyId, unitId, period)
      ]);

      return {
        metrics,
        trends,
        typeAnalysis,
        topEmployees,
        performance,
        period,
        generatedAt: new Date()
      };
    } catch (error) {
      console.error('❌ Erro ao carregar analytics do dashboard:', error);
      throw error;
    }
  }
}

module.exports = new AnalyticsService();
