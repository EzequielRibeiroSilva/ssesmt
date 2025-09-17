const { ASO, Employee, Unit, Company, ASOExam, ExamType } = require('../models');
const { Op } = require('sequelize');

class ASOAlertService {
  
  /**
   * Obter alertas pendentes de ASO para uma empresa/unidade
   * @param {string} companyId - ID da empresa
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Array} Lista de alertas de ASO
   */
  static async getPendingASOAlerts(companyId, unitId = null) {
    try {
      console.log('🔍 [ASO ALERT] Buscando alertas pendentes:', { companyId, unitId });

      // Construir filtros para ASO
      const asoWhere = {
        companyId,
        status: ['ativo', 'vencendo'] // ASOs ativos e próximos ao vencimento
      };

      // Se unitId foi fornecido, filtrar por unidade específica
      if (unitId) {
        asoWhere.unitId = unitId;
      }

      // Data atual para cálculos
      const today = new Date();
      const alertThreshold = new Date();
      alertThreshold.setDate(today.getDate() + 60); // 60 dias de antecedência

      // Buscar ASOs que estão próximos do vencimento ou próximo exame
      const asos = await ASO.findAll({
        where: {
          ...asoWhere,
          [Op.or]: [
            // ASOs próximos do vencimento (dataValidade)
            {
              dataValidade: {
                [Op.lte]: alertThreshold,
                [Op.gte]: today
              }
            },
            // ASOs já vencidos (dataValidade)
            {
              dataValidade: {
                [Op.lt]: today
              }
            },
            // ASOs próximos do próximo exame (proximoExame)
            {
              proximoExame: {
                [Op.lte]: alertThreshold,
                [Op.gte]: today
              }
            },
            // ASOs com próximo exame vencido
            {
              proximoExame: {
                [Op.lt]: today
              }
            }
          ]
        },
        include: [
          {
            model: Employee,
            as: 'employee',
            attributes: ['id', 'name', 'matricula', 'setor', 'funcao', 'UnitId'],
            required: true,
            include: [
              {
                model: Unit,
                as: 'unit',
                attributes: ['id', 'name', 'cnpj'],
                required: false
              }
            ]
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
          ['proximoExame', 'ASC']
        ]
      });

      console.log(`🔍 [ASO ALERT] Encontrados ${asos.length} ASOs com alertas`);

      // Processar e formatar alertas
      const alerts = [];
      
      asos.forEach(aso => {
        // Verificar alerta de validade
        if (aso.dataValidade) {
          const validityAlert = this.calculateAlert(aso.dataValidade, 'validade');
          alerts.push({
            id: `aso-${aso.id}-validade`,
            type: 'aso',
            subType: 'validade',
            asoId: aso.id,
            identificador: aso.identificador,
            employeeId: aso.employeeId,
            employeeName: aso.employee?.name || 'Nome não informado',
            employeeMatricula: aso.employee?.matricula || 'N/A',
            employeeSetor: aso.employee?.setor || 'Setor não informado',
            employeeFuncao: aso.employee?.funcao || 'Função não informada',
            employeeUnidade: aso.employee?.unit?.name || aso.unit?.name || 'Unidade não informada',
            unitId: aso.unitId,
            unitName: aso.unit?.name || 'Unidade não especificada',
            tipoASO: aso.tipoASO,
            dueDate: aso.dataValidade,
            message: validityAlert.message,
            status: 'pending',
            priority: validityAlert.priority,
            daysUntilDue: validityAlert.daysUntilDue,
            isExpired: validityAlert.daysUntilDue < 0
          });
        }

        // Verificar alerta de próximo exame
        if (aso.proximoExame) {
          const examAlert = this.calculateAlert(aso.proximoExame, 'proximo_exame');
          alerts.push({
            id: `aso-${aso.id}-proximo_exame`,
            type: 'aso',
            subType: 'proximo_exame',
            asoId: aso.id,
            identificador: aso.identificador,
            employeeId: aso.employeeId,
            employeeName: aso.employee?.name || 'Nome não informado',
            employeeMatricula: aso.employee?.matricula || 'N/A',
            employeeSetor: aso.employee?.setor || 'Setor não informado',
            employeeFuncao: aso.employee?.funcao || 'Função não informada',
            employeeUnidade: aso.employee?.unit?.name || aso.unit?.name || 'Unidade não informada',
            unitId: aso.unitId,
            unitName: aso.unit?.name || 'Unidade não especificada',
            tipoASO: aso.tipoASO,
            dueDate: aso.proximoExame,
            message: examAlert.message,
            status: 'pending',
            priority: examAlert.priority,
            daysUntilDue: examAlert.daysUntilDue,
            isExpired: examAlert.daysUntilDue < 0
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
      console.error('❌ [ASO ALERT] Erro ao buscar alertas:', error);
      throw error;
    }
  }

  /**
   * Calcular dados do alerta para uma data específica
   * @param {Date} dueDate - Data de vencimento
   * @param {string} type - Tipo do alerta ('validade' ou 'proximo_exame')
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
        ? `ASO vencido há ${Math.abs(daysUntilDue)} dias`
        : `Exame médico vencido há ${Math.abs(daysUntilDue)} dias`;
    } else if (daysUntilDue <= 7) {
      // Crítico (7 dias ou menos)
      priority = 'critical';
      message = type === 'validade'
        ? `ASO vence em ${daysUntilDue} dias`
        : `Exame médico em ${daysUntilDue} dias`;
    } else if (daysUntilDue <= 30) {
      // Alto (30 dias ou menos)
      priority = 'high';
      message = type === 'validade'
        ? `ASO vence em ${daysUntilDue} dias`
        : `Exame médico em ${daysUntilDue} dias`;
    } else {
      // Médio (mais de 30 dias)
      priority = 'medium';
      message = type === 'validade'
        ? `ASO vence em ${daysUntilDue} dias`
        : `Exame médico em ${daysUntilDue} dias`;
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
   * Obter estatísticas de alertas de ASO
   * @param {string} companyId - ID da empresa
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Object} Estatísticas dos alertas
   */
  static async getASOAlertStats(companyId, unitId = null) {
    try {
      console.log('📊 [ASO ALERT] Calculando estatísticas:', { companyId, unitId });

      const alerts = await this.getPendingASOAlerts(companyId, unitId);

      const stats = {
        total: alerts.length,
        critical: alerts.filter(a => a.priority === 'critical').length,
        high: alerts.filter(a => a.priority === 'high').length,
        medium: alerts.filter(a => a.priority === 'medium').length,
        low: alerts.filter(a => a.priority === 'low').length,
        expired: alerts.filter(a => a.isExpired).length,
        byType: {
          validade: alerts.filter(a => a.subType === 'validade').length,
          proximo_exame: alerts.filter(a => a.subType === 'proximo_exame').length
        },
        byTipoASO: {}
      };

      // Agrupar por tipo de ASO
      alerts.forEach(alert => {
        const tipo = alert.tipoASO || 'nao_especificado';
        if (!stats.byTipoASO[tipo]) {
          stats.byTipoASO[tipo] = 0;
        }
        stats.byTipoASO[tipo]++;
      });

      console.log('📊 [ASO ALERT] Estatísticas calculadas:', stats);
      return stats;

    } catch (error) {
      console.error('❌ [ASO ALERT] Erro ao calcular estatísticas:', error);
      throw error;
    }
  }

  /**
   * Verificar se há alertas urgentes de ASO (para sidebar)
   * @param {string} companyId - ID da empresa
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {boolean} True se há alertas urgentes
   */
  static async hasUrgentASOAlerts(companyId, unitId = null) {
    try {
      const alerts = await this.getPendingASOAlerts(companyId, unitId);

      // Considera urgente se há alertas que vencem em 7 dias ou menos
      const urgentAlerts = alerts.filter(alert => alert.daysUntilDue <= 7);

      return urgentAlerts.length > 0;

    } catch (error) {
      console.error('❌ [ASO ALERT] Erro ao verificar alertas urgentes:', error);
      return false;
    }
  }

  /**
   * Buscar funcionários que precisam fazer ASO em um período específico
   * @param {string} companyId - ID da empresa
   * @param {Date} startDate - Data de início
   * @param {Date} endDate - Data de fim
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Array} Lista de funcionários e exames
   */
  static async getASOScheduleByPeriod(companyId, startDate, endDate, unitId = null) {
    try {
      console.log('📅 [ASO ALERT] Buscando cronograma de ASO por período:', {
        companyId, startDate, endDate, unitId
      });

      const asoWhere = {
        companyId,
        status: ['ativo', 'vencendo']
      };

      if (unitId) {
        asoWhere.unitId = unitId;
      }

      // Buscar ASOs que vencem no período
      const asos = await ASO.findAll({
        where: {
          ...asoWhere,
          [Op.or]: [
            {
              dataValidade: {
                [Op.between]: [startDate, endDate]
              }
            },
            {
              proximoExame: {
                [Op.between]: [startDate, endDate]
              }
            }
          ]
        },
        include: [
          {
            model: Employee,
            as: 'employee',
            attributes: ['id', 'name', 'matricula', 'setor', 'funcao', 'admissao', 'UnitId'],
            required: true,
            include: [
              {
                model: Unit,
                as: 'unit',
                attributes: ['id', 'name', 'cnpj'],
                required: false
              }
            ]
          },
          {
            model: Unit,
            as: 'unit',
            attributes: ['id', 'name', 'cnpj'],
            required: false
          },
          {
            model: ASOExam,
            as: 'exams',
            include: [
              {
                model: ExamType,
                as: 'examType',
                attributes: ['id', 'nome', 'categoria', 'descricao']
              }
            ],
            required: false
          }
        ],
        order: [
          ['dataValidade', 'ASC'],
          ['proximoExame', 'ASC']
        ]
      });

      // Processar dados para o relatório
      const schedule = [];

      asos.forEach(aso => {
        // Obter lista de exames específicos ou usar padrão
        const examsList = aso.exams && aso.exams.length > 0
          ? aso.exams.map(exam => exam.examType?.nome).filter(Boolean)
          : ['Clínico Ocupacional']; // Exame padrão obrigatório

        const examsText = examsList.join(', ');

        // ASO vencendo (dataValidade)
        if (aso.dataValidade &&
            new Date(aso.dataValidade) >= new Date(startDate) &&
            new Date(aso.dataValidade) <= new Date(endDate)) {
          schedule.push({
            employeeId: aso.employeeId,
            employee_name: aso.employee?.name || 'Nome não informado',
            employee_matricula: aso.employee?.matricula || 'N/A',
            employee_setor: aso.employee?.setor || 'Setor não informado',
            employee_unidade: aso.employee?.unit?.name || aso.unit?.name || 'Unidade não informada',
            exam_type: 'Renovação de ASO',
            exames_medicos: examsText, // Nova coluna com exames específicos
            vencimento: aso.dataValidade,
            employeeAdmissao: aso.employee?.admissao,
            unitId: aso.unitId,
            unitName: aso.unit?.name || 'Unidade não especificada',
            asoId: aso.id,
            asoIdentificador: aso.identificador,
            tipoASO: aso.tipoASO,
            tipoExame: 'Renovação de ASO',
            dataVencimento: aso.dataValidade,
            motivoExame: 'Vencimento do ASO atual',
            prioridade: this.calculateAlert(aso.dataValidade, 'validade').priority
          });
        }

        // Próximo exame (proximoExame)
        if (aso.proximoExame &&
            new Date(aso.proximoExame) >= new Date(startDate) &&
            new Date(aso.proximoExame) <= new Date(endDate)) {
          schedule.push({
            employeeId: aso.employeeId,
            employee_name: aso.employee?.name || 'Nome não informado',
            employee_matricula: aso.employee?.matricula || 'N/A',
            employee_setor: aso.employee?.setor || 'Setor não informado',
            employee_unidade: aso.employee?.unit?.name || aso.unit?.name || 'Unidade não informada',
            exam_type: 'Exame Periódico',
            exames_medicos: examsText, // Nova coluna com exames específicos
            vencimento: aso.proximoExame,
            employeeAdmissao: aso.employee?.admissao,
            unitId: aso.unitId,
            unitName: aso.unit?.name || 'Unidade não especificada',
            asoId: aso.id,
            asoIdentificador: aso.identificador,
            tipoASO: aso.tipoASO,
            tipoExame: 'Exame Periódico',
            dataVencimento: aso.proximoExame,
            motivoExame: 'Exame médico periódico programado',
            prioridade: this.calculateAlert(aso.proximoExame, 'proximo_exame').priority
          });
        }
      });

      // Ordenar por data de vencimento
      schedule.sort((a, b) => new Date(a.dataVencimento) - new Date(b.dataVencimento));

      console.log(`📅 [ASO ALERT] Encontrados ${schedule.length} exames programados no período`);
      return schedule;

    } catch (error) {
      console.error('❌ [ASO ALERT] Erro ao buscar cronograma por período:', error);
      throw error;
    }
  }
}

module.exports = ASOAlertService;
