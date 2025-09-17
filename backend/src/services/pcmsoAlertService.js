const { PCMSO, PGR, Unit, Company } = require('../models');
const { Op } = require('sequelize');

class PCMSOAlertService {
  
  /**
   * Obter alertas pendentes de PCMSO para uma empresa/unidade
   * @param {string} companyId - ID da empresa
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Array} Lista de alertas de PCMSO
   */
  static async getPendingPCMSOAlerts(companyId, unitId = null) {
    try {
      console.log('🔍 [PCMSO ALERT] Buscando alertas pendentes:', { companyId, unitId });

      // Construir filtros para PCMSO
      const pcmsoWhere = {
        companyId,
        status: ['ativo', 'vencendo'] // PCMSOs ativos e próximos ao vencimento
      };

      // Se unitId foi fornecido, filtrar por unidade específica
      if (unitId) {
        pcmsoWhere.unitId = unitId;
      }

      // Data atual para cálculos
      const today = new Date();
      const alertThreshold = new Date();
      alertThreshold.setDate(today.getDate() + 60); // 60 dias de antecedência

      // Buscar PCMSOs que estão próximos do vencimento ou próxima revisão
      const pcmsos = await PCMSO.findAll({
        where: {
          ...pcmsoWhere,
          [Op.or]: [
            // PCMSOs próximos do vencimento (dataValidade)
            {
              dataValidade: {
                [Op.lte]: alertThreshold,
                [Op.gte]: today
              }
            },
            // PCMSOs já vencidos (dataValidade)
            {
              dataValidade: {
                [Op.lt]: today
              }
            },
            // PCMSOs próximos da próxima revisão (dataProximaRevisao)
            {
              dataProximaRevisao: {
                [Op.lte]: alertThreshold,
                [Op.gte]: today
              }
            },
            // PCMSOs com próxima revisão vencida
            {
              dataProximaRevisao: {
                [Op.lt]: today
              }
            }
          ]
        },
        include: [
          {
            model: PGR,
            as: 'pgr',
            attributes: ['id', 'identificador'],
            required: false
          },
          {
            model: Unit,
            as: 'unit',
            attributes: ['id', 'name', 'cnpj'],
            required: false
          }
        ],
        order: [
          ['dataValidade', 'ASC'],
          ['dataProximaRevisao', 'ASC']
        ]
      });

      console.log(`🔍 [PCMSO ALERT] Encontrados ${pcmsos.length} PCMSOs com alertas`);

      // Processar e formatar alertas
      const alerts = [];
      
      pcmsos.forEach(pcmso => {
        // Verificar alerta de validade
        if (pcmso.dataValidade) {
          const validityAlert = this.calculateAlert(pcmso.dataValidade, 'validade');
          alerts.push({
            id: `pcmso-${pcmso.id}-validade`,
            type: 'pcmso',
            subType: 'validade',
            pcmsoId: pcmso.id,
            identificador: pcmso.identificador,
            pgrId: pcmso.pgrId,
            pgrIdentificador: pcmso.pgr?.identificador || 'N/A',
            unitId: pcmso.unitId,
            unitName: pcmso.unit?.name || 'Unidade não especificada',
            responsavelTecnico: pcmso.responsavelTecnico,
            cargoResponsavel: pcmso.cargoResponsavel,
            dueDate: pcmso.dataValidade,
            message: validityAlert.message,
            status: 'pending',
            priority: validityAlert.priority,
            daysUntilDue: validityAlert.daysUntilDue,
            isExpired: validityAlert.daysUntilDue < 0
          });
        }

        // Verificar alerta de próxima revisão
        if (pcmso.dataProximaRevisao) {
          const reviewAlert = this.calculateAlert(pcmso.dataProximaRevisao, 'proxima_revisao');
          alerts.push({
            id: `pcmso-${pcmso.id}-proxima_revisao`,
            type: 'pcmso',
            subType: 'proxima_revisao',
            pcmsoId: pcmso.id,
            identificador: pcmso.identificador,
            pgrId: pcmso.pgrId,
            pgrIdentificador: pcmso.pgr?.identificador || 'N/A',
            unitId: pcmso.unitId,
            unitName: pcmso.unit?.name || 'Unidade não especificada',
            responsavelTecnico: pcmso.responsavelTecnico,
            cargoResponsavel: pcmso.cargoResponsavel,
            dueDate: pcmso.dataProximaRevisao,
            message: reviewAlert.message,
            status: 'pending',
            priority: reviewAlert.priority,
            daysUntilDue: reviewAlert.daysUntilDue,
            isExpired: reviewAlert.daysUntilDue < 0
          });
        }
      });

      // Ordenar por prioridade e data
      alerts.sort((a, b) => {
        const priorityOrder = { 'critical': 0, 'high': 1, 'medium': 2, 'low': 3 };
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        }
        return new Date(a.dueDate) - new Date(b.dueDate);
      });

      return alerts;

    } catch (error) {
      console.error('❌ [PCMSO ALERT] Erro ao buscar alertas:', error);
      throw error;
    }
  }

  /**
   * Obter cronograma de PCMSOs por período
   * @param {string} companyId - ID da empresa
   * @param {string} startDate - Data de início (YYYY-MM-DD)
   * @param {string} endDate - Data de fim (YYYY-MM-DD)
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Array} Lista de PCMSOs que vencem no período
   */
  static async getPCMSOScheduleByPeriod(companyId, startDate, endDate, unitId = null) {
    try {
      console.log('📅 [PCMSO SCHEDULE] Buscando cronograma por período:', { companyId, startDate, endDate, unitId });

      const start = new Date(startDate);
      const end = new Date(endDate);

      // Validar datas
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new Error('Formato de data inválido');
      }

      // Construir filtros
      const whereClause = {
        companyId,
        status: ['ativo', 'vencendo'],
        [Op.or]: [
          {
            dataValidade: {
              [Op.between]: [start, end]
            }
          },
          {
            dataProximaRevisao: {
              [Op.between]: [start, end]
            }
          }
        ]
      };

      if (unitId) {
        whereClause.unitId = unitId;
      }

      // Buscar PCMSOs que vencem no período
      const pcmsos = await PCMSO.findAll({
        where: whereClause,
        include: [
          {
            model: PGR,
            as: 'pgr',
            attributes: ['id', 'identificador'],
            required: false
          },
          {
            model: Unit,
            as: 'unit',
            attributes: ['id', 'name', 'cnpj'],
            required: false
          }
        ],
        order: [
          ['dataValidade', 'ASC'],
          ['dataProximaRevisao', 'ASC']
        ]
      });

      console.log(`📅 [PCMSO SCHEDULE] Encontrados ${pcmsos.length} PCMSOs no período`);

      // Formatar dados para o cronograma
      const schedule = pcmsos.map(pcmso => {
        // Determinar qual data usar (validade ou próxima revisão)
        const validadeDate = new Date(pcmso.dataValidade);
        const revisaoDate = pcmso.dataProximaRevisao ? new Date(pcmso.dataProximaRevisao) : null;

        let dueDate = validadeDate;
        let alertType = 'validade';

        if (revisaoDate && revisaoDate >= start && revisaoDate <= end) {
          if (!validadeDate || revisaoDate < validadeDate) {
            dueDate = revisaoDate;
            alertType = 'revisao';
          }
        }

        const daysUntilDue = Math.ceil((dueDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));

        return {
          id: `pcmso-${pcmso.id}`,
          type: 'pcmso',
          subType: alertType,
          pcmsoId: pcmso.id,
          identificador: pcmso.identificador,
          pgrId: pcmso.pgrId,
          pgrIdentificador: pcmso.pgr?.identificador || 'N/A',
          unitId: pcmso.unitId,
          unitName: pcmso.unit?.name || 'Unidade não especificada',
          dueDate: dueDate.toISOString(),
          message: `PCMSO ${pcmso.identificador} - ${alertType === 'validade' ? 'Vencimento' : 'Revisão'} em ${dueDate.toLocaleDateString('pt-BR')}`,
          priority: this.calculatePriority(daysUntilDue),
          daysUntilDue,
          isExpired: daysUntilDue < 0,
          responsavelTecnico: pcmso.responsavelTecnico,
          cargoResponsavel: pcmso.cargoResponsavel,
          totalColaboradores: pcmso.totalColaboradores,
          periodicidadeExames: pcmso.periodicidadeExames
        };
      });

      return schedule;

    } catch (error) {
      console.error('❌ [PCMSO SCHEDULE] Erro ao buscar cronograma:', error);
      throw error;
    }
  }

  /**
   * Calcular dados do alerta para uma data específica
   * @param {Date} dueDate - Data de vencimento
   * @param {string} type - Tipo do alerta ('validade' ou 'proxima_revisao')
   * @returns {Object} Dados do alerta
   */
  static calculateAlert(dueDate, type) {
    const today = new Date();
    const diffTime = new Date(dueDate).getTime() - today.getTime();
    const daysUntilDue = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    let priority, message;

    if (daysUntilDue < 0) {
      // Vencido
      priority = 'critical';
      message = type === 'validade' 
        ? `PCMSO vencido há ${Math.abs(daysUntilDue)} dias`
        : `Revisão de PCMSO vencida há ${Math.abs(daysUntilDue)} dias`;
    } else if (daysUntilDue <= 7) {
      // Crítico (7 dias ou menos)
      priority = 'critical';
      message = type === 'validade'
        ? `PCMSO vence em ${daysUntilDue} dias`
        : `Revisão de PCMSO em ${daysUntilDue} dias`;
    } else if (daysUntilDue <= 30) {
      // Alto (30 dias ou menos)
      priority = 'high';
      message = type === 'validade'
        ? `PCMSO vence em ${daysUntilDue} dias`
        : `Revisão de PCMSO em ${daysUntilDue} dias`;
    } else {
      // Médio (mais de 30 dias)
      priority = 'medium';
      message = type === 'validade'
        ? `PCMSO vence em ${daysUntilDue} dias`
        : `Revisão de PCMSO em ${daysUntilDue} dias`;
    }

    return {
      type,
      dueDate,
      message,
      priority,
      daysUntilDue
    };
  }

  /**
   * Obter estatísticas de alertas de PCMSO
   * @param {string} companyId - ID da empresa
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Object} Estatísticas dos alertas
   */
  static async getPCMSOAlertStats(companyId, unitId = null) {
    try {
      console.log('📊 [PCMSO ALERT] Calculando estatísticas:', { companyId, unitId });

      const alerts = await this.getPendingPCMSOAlerts(companyId, unitId);

      const stats = {
        total: alerts.length,
        critical: alerts.filter(a => a.priority === 'critical').length,
        high: alerts.filter(a => a.priority === 'high').length,
        medium: alerts.filter(a => a.priority === 'medium').length,
        low: alerts.filter(a => a.priority === 'low').length,
        expired: alerts.filter(a => a.isExpired).length,
        byType: {
          validade: alerts.filter(a => a.subType === 'validade').length,
          proxima_revisao: alerts.filter(a => a.subType === 'proxima_revisao').length
        },
        byUnit: {}
      };

      // Agrupar por unidade
      alerts.forEach(alert => {
        const unitName = alert.unitName || 'sem_unidade';
        if (!stats.byUnit[unitName]) {
          stats.byUnit[unitName] = 0;
        }
        stats.byUnit[unitName]++;
      });

      console.log('📊 [PCMSO ALERT] Estatísticas calculadas:', stats);
      return stats;

    } catch (error) {
      console.error('❌ [PCMSO ALERT] Erro ao calcular estatísticas:', error);
      throw error;
    }
  }

  /**
   * Verificar se há alertas urgentes de PCMSO (para sidebar)
   * @param {string} companyId - ID da empresa
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {boolean} True se há alertas urgentes
   */
  static async hasUrgentPCMSOAlerts(companyId, unitId = null) {
    try {
      const alerts = await this.getPendingPCMSOAlerts(companyId, unitId);

      // Considera urgente se há alertas que vencem em 7 dias ou menos
      const urgentAlerts = alerts.filter(alert => alert.daysUntilDue <= 7);

      return urgentAlerts.length > 0;

    } catch (error) {
      console.error('❌ [PCMSO ALERT] Erro ao verificar alertas urgentes:', error);
      return false;
    }
  }

  /**
   * Buscar PCMSOs que precisam de revisão em um período específico
   * @param {string} companyId - ID da empresa
   * @param {Date} startDate - Data de início
   * @param {Date} endDate - Data de fim
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Array} Lista de PCMSOs e revisões
   */
  static async getPCMSOScheduleByPeriod(companyId, startDate, endDate, unitId = null) {
    try {
      console.log('📅 [PCMSO ALERT] Buscando cronograma de PCMSO por período:', {
        companyId, startDate, endDate, unitId
      });

      const pcmsoWhere = {
        companyId,
        status: ['ativo', 'vencendo']
      };

      if (unitId) {
        pcmsoWhere.unitId = unitId;
      }

      // Buscar PCMSOs que vencem no período
      const pcmsos = await PCMSO.findAll({
        where: {
          ...pcmsoWhere,
          [Op.or]: [
            {
              dataValidade: {
                [Op.between]: [startDate, endDate]
              }
            },
            {
              dataProximaRevisao: {
                [Op.between]: [startDate, endDate]
              }
            }
          ]
        },
        include: [
          {
            model: PGR,
            as: 'pgr',
            attributes: ['id', 'identificador'],
            required: false
          },
          {
            model: Unit,
            as: 'unit',
            attributes: ['id', 'name', 'cnpj'],
            required: false
          }
        ],
        order: [
          ['dataValidade', 'ASC'],
          ['dataProximaRevisao', 'ASC']
        ]
      });

      // Processar dados para o relatório
      const schedule = [];

      pcmsos.forEach(pcmso => {
        // PCMSO vencendo (dataValidade)
        if (pcmso.dataValidade &&
            new Date(pcmso.dataValidade) >= new Date(startDate) &&
            new Date(pcmso.dataValidade) <= new Date(endDate)) {
          schedule.push({
            pcmsoId: pcmso.id,
            identificador: pcmso.identificador,
            pgrId: pcmso.pgrId,
            pgrIdentificador: pcmso.pgr?.identificador || 'N/A',
            unitId: pcmso.unitId,
            unitName: pcmso.unit?.name || 'Unidade não especificada',
            responsavelTecnico: pcmso.responsavelTecnico,
            cargoResponsavel: pcmso.cargoResponsavel,
            tipoEvento: 'Renovação de PCMSO',
            dataVencimento: pcmso.dataValidade,
            motivoEvento: 'Vencimento do PCMSO atual',
            prioridade: this.calculateAlert(pcmso.dataValidade, 'validade').priority
          });
        }

        // Próxima revisão (dataProximaRevisao)
        if (pcmso.dataProximaRevisao &&
            new Date(pcmso.dataProximaRevisao) >= new Date(startDate) &&
            new Date(pcmso.dataProximaRevisao) <= new Date(endDate)) {
          schedule.push({
            pcmsoId: pcmso.id,
            identificador: pcmso.identificador,
            pgrId: pcmso.pgrId,
            pgrIdentificador: pcmso.pgr?.identificador || 'N/A',
            unitId: pcmso.unitId,
            unitName: pcmso.unit?.name || 'Unidade não especificada',
            responsavelTecnico: pcmso.responsavelTecnico,
            cargoResponsavel: pcmso.cargoResponsavel,
            tipoEvento: 'Revisão de PCMSO',
            dataVencimento: pcmso.dataProximaRevisao,
            motivoEvento: 'Revisão programada do PCMSO',
            prioridade: this.calculateAlert(pcmso.dataProximaRevisao, 'proxima_revisao').priority
          });
        }
      });

      // Ordenar por data de vencimento
      schedule.sort((a, b) => new Date(a.dataVencimento) - new Date(b.dataVencimento));

      console.log(`📅 [PCMSO ALERT] Encontrados ${schedule.length} eventos programados no período`);
      return schedule;

    } catch (error) {
      console.error('❌ [PCMSO ALERT] Erro ao buscar cronograma por período:', error);
      throw error;
    }
  }
}

module.exports = PCMSOAlertService;
