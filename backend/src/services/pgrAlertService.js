const { PGR, Unit, Company } = require('../models');
const { Op } = require('sequelize');

/**
 * Serviço para detectar alertas de PGR
 * Segue o mesmo padrão dos alertas de EPI existentes
 */
class PGRAlertService {
  
  /**
   * Obter alertas pendentes de PGR para uma empresa/unidade
   * @param {string} companyId - ID da empresa
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Array} Lista de alertas de PGR
   */
  static async getPendingPGRAlerts(companyId, unitId = null) {
    try {
      console.log('🔍 [PGR ALERT] Buscando alertas pendentes:', { companyId, unitId });

      // Construir filtros para PGR
      const pgrWhere = {
        companyId,
        status: ['ativo', 'vencendo'] // PGRs ativos e próximos ao vencimento
      };

      // Se unitId foi fornecido, filtrar por unidade específica
      if (unitId) {
        pgrWhere.unitId = unitId;
      }

      // Data atual para cálculos
      const today = new Date();
      const alertThreshold = new Date();
      alertThreshold.setDate(today.getDate() + 60); // 60 dias de antecedência

      // Buscar PGRs que estão próximos do vencimento ou revisão
      const pgrs = await PGR.findAll({
        where: {
          ...pgrWhere,
          [Op.or]: [
            // PGRs próximos do vencimento (dataValidade)
            {
              dataValidade: {
                [Op.lte]: alertThreshold,
                [Op.gte]: today
              }
            },
            // PGRs já vencidos (dataValidade)
            {
              dataValidade: {
                [Op.lt]: today
              }
            },
            // PGRs próximos da próxima revisão (se existir campo)
            {
              dataProximaRevisao: {
                [Op.lte]: alertThreshold,
                [Op.gte]: today
              }
            },
            // PGRs com revisão vencida (se existir campo)
            {
              dataProximaRevisao: {
                [Op.lt]: today
              }
            }
          ]
        },
        include: [
          {
            model: Unit,
            as: 'unit',
            attributes: ['id', 'name', 'cnpj'],
            required: false
          }
        ],
        order: [['dataValidade', 'ASC']]
      });

      console.log(`🔍 [PGR ALERT] Encontrados ${pgrs.length} PGRs com alertas`);

      // Processar e formatar alertas
      const alerts = pgrs.map(pgr => {
        const validityAlert = this.calculateAlert(pgr.dataValidade, 'validade');
        const revisionAlert = pgr.dataProximaRevisao ?
          this.calculateAlert(pgr.dataProximaRevisao, 'revisao') : null;

        // Determinar qual alerta é mais urgente
        const primaryAlert = this.getPrimaryAlert(validityAlert, revisionAlert);

        return {
          id: `pgr-${pgr.id}-${primaryAlert.type}`,
          type: 'pgr',
          subType: primaryAlert.type, // 'validade' ou 'revisao'
          pgrId: pgr.id,
          identificador: pgr.identificador,
          unitId: pgr.unitId,
          unitName: pgr.unit?.name || 'Unidade não especificada',
          dueDate: primaryAlert.dueDate,
          message: primaryAlert.message,
          status: 'pending',
          priority: primaryAlert.priority,
          daysUntilDue: primaryAlert.daysUntilDue,
          isExpired: primaryAlert.daysUntilDue < 0
        };
      });

      return alerts;

    } catch (error) {
      console.error('❌ [PGR ALERT] Erro ao buscar alertas:', error);
      throw error;
    }
  }

  /**
   * Obter cronograma de PGRs por período
   * @param {string} companyId - ID da empresa
   * @param {string} startDate - Data de início (YYYY-MM-DD)
   * @param {string} endDate - Data de fim (YYYY-MM-DD)
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Array} Lista de PGRs que vencem no período
   */
  static async getPGRScheduleByPeriod(companyId, startDate, endDate, unitId = null) {
    try {
      console.log('📅 [PGR SCHEDULE] Buscando cronograma por período:', { companyId, startDate, endDate, unitId });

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

      // Buscar PGRs que vencem no período
      const pgrs = await PGR.findAll({
        where: whereClause,
        include: [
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

      console.log(`📅 [PGR SCHEDULE] Encontrados ${pgrs.length} PGRs no período`);

      // Formatar dados para o cronograma
      const schedule = pgrs.map(pgr => {
        // Determinar qual data usar (validade ou próxima revisão)
        const validadeDate = new Date(pgr.dataValidade);
        const revisaoDate = pgr.dataProximaRevisao ? new Date(pgr.dataProximaRevisao) : null;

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
          id: `pgr-${pgr.id}`,
          type: 'pgr',
          subType: alertType,
          pgrId: pgr.id,
          identificador: pgr.identificador,
          unitId: pgr.unitId,
          unitName: pgr.unit?.name || 'Unidade não especificada',
          dueDate: dueDate.toISOString(),
          message: `PGR ${pgr.identificador} - ${alertType === 'validade' ? 'Vencimento' : 'Revisão'} em ${dueDate.toLocaleDateString('pt-BR')}`,
          priority: this.calculatePriority(daysUntilDue),
          daysUntilDue,
          isExpired: daysUntilDue < 0,
          responsavelTecnico: pgr.responsavelTecnico,
          cargoResponsavel: pgr.cargoResponsavel
        };
      });

      return schedule;

    } catch (error) {
      console.error('❌ [PGR SCHEDULE] Erro ao buscar cronograma:', error);
      throw error;
    }
  }

  /**
   * Calcular dados do alerta para uma data específica
   * @param {Date} dueDate - Data de vencimento
   * @param {string} type - Tipo do alerta ('validade' ou 'revisao')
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
        ? `PGR vencido há ${Math.abs(daysUntilDue)} dias`
        : `Revisão do PGR vencida há ${Math.abs(daysUntilDue)} dias`;
    } else if (daysUntilDue <= 7) {
      // Crítico (7 dias ou menos)
      priority = 'critical';
      message = type === 'validade'
        ? `PGR vence em ${daysUntilDue} dias`
        : `Revisão do PGR em ${daysUntilDue} dias`;
    } else if (daysUntilDue <= 30) {
      // Alto (30 dias ou menos)
      priority = 'high';
      message = type === 'validade'
        ? `PGR vence em ${daysUntilDue} dias`
        : `Revisão do PGR em ${daysUntilDue} dias`;
    } else {
      // Médio (mais de 30 dias)
      priority = 'medium';
      message = type === 'validade'
        ? `PGR vence em ${daysUntilDue} dias`
        : `Revisão do PGR em ${daysUntilDue} dias`;
    }

    return {
      type,
      dueDate,
      daysUntilDue,
      priority,
      message
    };
  }

  /**
   * Determinar qual alerta é mais urgente entre validade e revisão
   * @param {Object} validityAlert - Alerta de validade
   * @param {Object} revisionAlert - Alerta de revisão (pode ser null)
   * @returns {Object} Alerta primário
   */
  static getPrimaryAlert(validityAlert, revisionAlert) {
    if (!revisionAlert) {
      return validityAlert;
    }

    // Priorizar por urgência (menor número de dias)
    if (validityAlert.daysUntilDue <= revisionAlert.daysUntilDue) {
      return validityAlert;
    } else {
      return revisionAlert;
    }
  }

  /**
   * Obter estatísticas de alertas de PGR
   * @param {string} companyId - ID da empresa
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Object} Estatísticas dos alertas
   */
  static async getPGRAlertStats(companyId, unitId = null) {
    try {
      const alerts = await this.getPendingPGRAlerts(companyId, unitId);

      const stats = {
        total: alerts.length,
        critical: alerts.filter(a => a.priority === 'critical').length,
        high: alerts.filter(a => a.priority === 'high').length,
        medium: alerts.filter(a => a.priority === 'medium').length,
        expired: alerts.filter(a => a.isExpired).length,
        upcoming: alerts.filter(a => !a.isExpired && a.daysUntilDue <= 30).length
      };

      return stats;

    } catch (error) {
      console.error('❌ [PGR ALERT] Erro ao calcular estatísticas:', error);
      throw error;
    }
  }

  /**
   * Verificar se há alertas urgentes (para sidebar)
   * @param {string} companyId - ID da empresa
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {boolean} True se há alertas urgentes
   */
  static async hasUrgentPGRAlerts(companyId, unitId = null) {
    try {
      const alerts = await this.getPendingPGRAlerts(companyId, unitId);
      
      // Considera urgente se há alertas que vencem em 7 dias ou menos
      const urgentAlerts = alerts.filter(alert => alert.daysUntilDue <= 7);
      
      return urgentAlerts.length > 0;

    } catch (error) {
      console.error('❌ [PGR ALERT] Erro ao verificar alertas urgentes:', error);
      return false;
    }
  }
}

module.exports = PGRAlertService;
