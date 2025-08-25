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
