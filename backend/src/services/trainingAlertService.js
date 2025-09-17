const { TrainingDelivery, TrainingAlert, Training, Employee, Unit } = require('../models');
const { Op } = require('sequelize');

class TrainingAlertService {
  
  /**
   * Gerar alertas para treinamentos próximos do vencimento
   */
  static async generateTrainingAlerts() {
    try {
      console.log('🔔 Iniciando geração de alertas de treinamento...');

      const now = new Date();
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(now.getDate() + 30);

      const sevenDaysFromNow = new Date();
      sevenDaysFromNow.setDate(now.getDate() + 7);

      // Buscar treinamentos que vencem nos próximos 30 dias
      const expiringDeliveries = await TrainingDelivery.findAll({
        where: {
          status: 'ativo',
          expirationDate: {
            [Op.between]: [now, thirtyDaysFromNow]
          }
        },
        include: [
          {
            model: Training,
            as: 'training',
            attributes: ['id', 'name', 'category']
          },
          {
            model: Employee,
            as: 'employee',
            attributes: ['id', 'name', 'matricula'],
            include: [
              {
                model: Unit,
                as: 'unit',
                attributes: ['id', 'name']
              }
            ]
          }
        ]
      });

      let alertsCreated = 0;
      let alertsUpdated = 0;

      for (const delivery of expiringDeliveries) {
        const daysUntilExpiration = Math.ceil((delivery.expirationDate - now) / (1000 * 60 * 60 * 24));
        
        // Determinar tipo e prioridade do alerta
        let alertType = 'renewal';
        let priority = 'medium';
        
        if (daysUntilExpiration <= 0) {
          alertType = 'expired';
          priority = 'critical';
        } else if (daysUntilExpiration <= 7) {
          priority = 'high';
        } else if (daysUntilExpiration <= 15) {
          priority = 'medium';
        } else {
          priority = 'low';
        }

        // Verificar se já existe alerta para esta realização
        const existingAlert = await TrainingAlert.findOne({
          where: {
            TrainingDeliveryId: delivery.id,
            status: 'pending'
          }
        });

        const alertMessage = this.generateAlertMessage(delivery, daysUntilExpiration);

        if (existingAlert) {
          // Atualizar alerta existente
          await existingAlert.update({
            type: alertType,
            priority,
            message: alertMessage,
            daysUntilDue: daysUntilExpiration,
            dueDate: delivery.expirationDate
          });
          alertsUpdated++;
        } else {
          // Criar novo alerta
          await TrainingAlert.create({
            EmployeeId: delivery.EmployeeId,
            TrainingDeliveryId: delivery.id,
            type: alertType,
            dueDate: delivery.expirationDate,
            message: alertMessage,
            priority,
            daysUntilDue: daysUntilExpiration,
            status: 'pending'
          });
          alertsCreated++;
        }
      }

      // Marcar como resolvidos os alertas de treinamentos que foram renovados
      const resolvedCount = await this.resolveRenewedTrainingAlerts();

      console.log(`✅ Alertas de treinamento processados:`);
      console.log(`   - Criados: ${alertsCreated}`);
      console.log(`   - Atualizados: ${alertsUpdated}`);
      console.log(`   - Resolvidos: ${resolvedCount}`);

      return {
        created: alertsCreated,
        updated: alertsUpdated,
        resolved: resolvedCount
      };

    } catch (error) {
      console.error('❌ Erro ao gerar alertas de treinamento:', error);
      throw error;
    }
  }

  /**
   * Gerar mensagem do alerta
   */
  static generateAlertMessage(delivery, daysUntilExpiration) {
    const trainingName = delivery.training.name;
    const employeeName = delivery.employee.name;
    const unitName = delivery.employee.unit?.name || 'Unidade não especificada';

    if (daysUntilExpiration <= 0) {
      const daysOverdue = Math.abs(daysUntilExpiration);
      return `⚠️ VENCIDO: O treinamento "${trainingName}" do funcionário ${employeeName} (${unitName}) venceu há ${daysOverdue} dia(s). Reciclagem necessária imediatamente.`;
    } else if (daysUntilExpiration <= 7) {
      return `🔔 URGENTE: O treinamento "${trainingName}" do funcionário ${employeeName} (${unitName}) vence em ${daysUntilExpiration} dia(s). Agendar reciclagem.`;
    } else if (daysUntilExpiration <= 15) {
      return `📅 ATENÇÃO: O treinamento "${trainingName}" do funcionário ${employeeName} (${unitName}) vence em ${daysUntilExpiration} dias. Planejar reciclagem.`;
    } else {
      return `📋 LEMBRETE: O treinamento "${trainingName}" do funcionário ${employeeName} (${unitName}) vence em ${daysUntilExpiration} dias.`;
    }
  }

  /**
   * Resolver alertas de treinamentos que foram renovados
   */
  static async resolveRenewedTrainingAlerts() {
    try {
      // Buscar alertas pendentes onde o funcionário já tem um treinamento mais recente do mesmo tipo
      const pendingAlerts = await TrainingAlert.findAll({
        where: { status: 'pending' },
        include: [
          {
            model: TrainingDelivery,
            as: 'trainingDelivery',
            include: [
              {
                model: Training,
                as: 'training'
              }
            ]
          }
        ]
      });

      let resolvedCount = 0;

      for (const alert of pendingAlerts) {
        const { EmployeeId } = alert;
        const { TrainingId } = alert.trainingDelivery;
        const alertDate = alert.trainingDelivery.trainingDate;

        // Verificar se existe um treinamento mais recente do mesmo tipo para o mesmo funcionário
        const newerTraining = await TrainingDelivery.findOne({
          where: {
            EmployeeId,
            TrainingId,
            trainingDate: { [Op.gt]: alertDate },
            status: 'ativo'
          }
        });

        if (newerTraining) {
          await alert.update({
            status: 'resolved',
            resolvedAt: new Date()
          });
          resolvedCount++;
        }
      }

      return resolvedCount;
    } catch (error) {
      console.error('❌ Erro ao resolver alertas renovados:', error);
      return 0;
    }
  }

  /**
   * Obter alertas pendentes de treinamento para uma empresa/unidade
   * @param {string} companyId - ID da empresa
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Array} Lista de alertas de treinamento
   */
  static async getPendingTrainingAlerts(companyId, unitId = null) {
    try {
      console.log('🔍 [TRAINING ALERT] Buscando alertas pendentes:', { companyId, unitId });

      // Construir filtros para funcionários
      const employeeWhere = { CompanyId: companyId };
      if (unitId) {
        employeeWhere.UnitId = unitId;
      }

      // Buscar alertas pendentes de treinamento
      const trainingAlerts = await TrainingAlert.findAll({
        where: { status: 'pending' },
        include: [
          {
            model: TrainingDelivery,
            as: 'trainingDelivery',
            include: [
              {
                model: Training,
                as: 'training',
                attributes: ['id', 'name', 'category', 'defaultValidityMonths']
              },
              {
                model: Employee,
                as: 'employee',
                where: employeeWhere,
                attributes: ['id', 'name', 'matricula', 'setor', 'funcao', 'UnitId'],
                include: [
                  {
                    model: Unit,
                    as: 'unit',
                    attributes: ['id', 'name', 'cnpj'],
                    required: false
                  }
                ]
              }
            ]
          }
        ],
        order: [['dueDate', 'ASC']]
      });

      console.log(`🔍 [TRAINING ALERT] Encontrados ${trainingAlerts.length} alertas de treinamento`);

      // Formatar alertas para o padrão unificado
      const formattedAlerts = trainingAlerts.map(alert => ({
        id: `training-${alert.id}`,
        type: 'training',
        subType: 'expiration',
        trainingAlertId: alert.id,
        trainingDeliveryId: alert.TrainingDeliveryId,
        trainingId: alert.trainingDelivery?.training?.id,
        trainingName: alert.trainingDelivery?.training?.name || 'Treinamento não especificado',
        trainingCategory: alert.trainingDelivery?.training?.category || 'N/A',
        employeeId: alert.EmployeeId,
        employeeName: alert.trainingDelivery?.employee?.name || 'Nome não disponível',
        employeeMatricula: alert.trainingDelivery?.employee?.matricula || 'N/A',
        employeeSetor: alert.trainingDelivery?.employee?.setor || 'N/A',
        employeeFuncao: alert.trainingDelivery?.employee?.funcao || 'N/A',
        unitId: alert.trainingDelivery?.employee?.UnitId,
        unitName: alert.trainingDelivery?.employee?.unit?.name || 'Unidade não especificada',
        dueDate: alert.dueDate,
        message: alert.message,
        status: alert.status,
        priority: alert.priority,
        daysUntilDue: this.calculateDaysUntilDue(alert.dueDate),
        isExpired: new Date(alert.dueDate) < new Date()
      }));

      return formattedAlerts;

    } catch (error) {
      console.error('❌ [TRAINING ALERT] Erro ao buscar alertas:', error);
      throw error;
    }
  }

  /**
   * Calcular dias até o vencimento
   * @param {Date} dueDate - Data de vencimento
   * @returns {number} Dias até o vencimento
   */
  static calculateDaysUntilDue(dueDate) {
    const today = new Date();
    const diffTime = new Date(dueDate).getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  /**
   * Obter estatísticas de alertas de treinamento
   */
  static async getTrainingAlertStats(companyId) {
    try {
      const stats = await TrainingAlert.findAll({
        attributes: [
          'priority',
          [require('sequelize').fn('COUNT', require('sequelize').col('TrainingAlert.id')), 'count']
        ],
        include: [
          {
            model: Employee,
            as: 'employee',
            where: { CompanyId: companyId },
            attributes: []
          }
        ],
        where: { status: 'pending' },
        group: ['priority'],
        raw: true
      });

      const result = {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        total: 0
      };

      stats.forEach(stat => {
        result[stat.priority] = parseInt(stat.count);
        result.total += parseInt(stat.count);
      });

      return result;
    } catch (error) {
      console.error('❌ Erro ao obter estatísticas de alertas:', error);
      return { critical: 0, high: 0, medium: 0, low: 0, total: 0 };
    }
  }

  /**
   * Marcar alerta como resolvido
   */
  static async resolveAlert(alertId, userId) {
    try {
      const alert = await TrainingAlert.findByPk(alertId);
      
      if (!alert) {
        throw new Error('Alerta não encontrado');
      }

      if (alert.status === 'resolved') {
        throw new Error('Alerta já foi resolvido');
      }

      await alert.update({
        status: 'resolved',
        resolvedAt: new Date(),
        resolvedBy: userId
      });

      return alert;
    } catch (error) {
      console.error('❌ Erro ao resolver alerta:', error);
      throw error;
    }
  }
}

module.exports = TrainingAlertService;
