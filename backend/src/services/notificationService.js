const { DigitalConfirmation, Employee, Company, Unit, Equipment, Training } = require('../models');
const { Op } = require('sequelize');
// NOTA: Sistema migrado para WhatsApp - Serviço de email desabilitado
// const emailService = require('./emailService');

class NotificationService {
  constructor() {
    this.notificationTypes = {
      CONFIRMATION_REMINDER: 'confirmation_reminder',
      CONFIRMATION_URGENT: 'confirmation_urgent',
      CONFIRMATION_EXPIRED: 'confirmation_expired',
      SYSTEM_ALERT: 'system_alert'
    };
    
    this.reminderSchedule = {
      FIRST_REMINDER: 5, // 5 dias antes do vencimento
      SECOND_REMINDER: 2, // 2 dias antes do vencimento
      URGENT_REMINDER: 1, // 1 dia antes do vencimento
      EXPIRED_NOTIFICATION: 0 // No dia do vencimento
    };
  }

  /**
   * Processar todas as notificações pendentes
   */
  async processAllNotifications() {
    try {
      console.log('🔔 Iniciando processamento de notificações...');

      const results = {
        confirmationReminders: await this.processConfirmationReminders(),
        expiredNotifications: await this.processExpiredConfirmations(),
        systemAlerts: await this.processSystemAlerts()
      };

      console.log('✅ Processamento de notificações concluído:', results);
      return results;
    } catch (error) {
      console.error('❌ Erro no processamento de notificações:', error);
      throw error;
    }
  }

  /**
   * Processar lembretes de confirmações pendentes
   */
  async processConfirmationReminders() {
    try {
      console.log('📧 Processando lembretes de confirmações...');

      const now = new Date();
      const results = {
        firstReminders: 0,
        secondReminders: 0,
        urgentReminders: 0
      };

      // Buscar confirmações pendentes que precisam de lembrete
      const pendingConfirmations = await DigitalConfirmation.findAll({
        where: {
          status: 'pending',
          expiresAt: {
            [Op.gt]: now // Ainda não expiradas
          }
        },
        include: [
          {
            model: Employee,
            as: 'Employee',
            include: [
              { model: Company },
              { model: Unit, as: 'unit' }
            ]
          }
        ]
      });

      for (const confirmation of pendingConfirmations) {
        const daysUntilExpiration = Math.ceil((confirmation.expiresAt - now) / (1000 * 60 * 60 * 24));
        
        // Verificar se já foi enviado lembrete para este período
        const lastReminderSent = confirmation.metadata?.lastReminderSent;
        const reminderType = this.getReminderType(daysUntilExpiration);
        
        if (reminderType && (!lastReminderSent || lastReminderSent !== reminderType)) {
          await this.sendConfirmationReminder(confirmation, reminderType);
          
          // Atualizar metadata para evitar reenvios
          await confirmation.update({
            metadata: {
              ...confirmation.metadata,
              lastReminderSent: reminderType,
              lastReminderDate: new Date()
            }
          });

          results[reminderType]++;
        }
      }

      console.log(`📧 Lembretes enviados:`, results);
      return results;
    } catch (error) {
      console.error('❌ Erro ao processar lembretes:', error);
      throw error;
    }
  }

  /**
   * Processar confirmações expiradas
   */
  async processExpiredConfirmations() {
    try {
      console.log('⏰ Processando confirmações expiradas...');

      const now = new Date();
      let expiredCount = 0;

      // Buscar confirmações que expiraram
      const expiredConfirmations = await DigitalConfirmation.findAll({
        where: {
          status: 'pending',
          expiresAt: {
            [Op.lt]: now
          }
        },
        include: [
          {
            model: Employee,
            as: 'Employee',
            include: [
              { model: Company },
              { model: Unit, as: 'unit' }
            ]
          }
        ]
      });

      for (const confirmation of expiredConfirmations) {
        // Marcar como expirada
        await confirmation.update({
          status: 'expired',
          metadata: {
            ...confirmation.metadata,
            expiredAt: new Date(),
            expiredNotificationSent: true
          }
        });

        // Enviar notificação de expiração
        await this.sendExpirationNotification(confirmation);
        expiredCount++;
      }

      console.log(`⏰ Confirmações expiradas processadas: ${expiredCount}`);
      return expiredCount;
    } catch (error) {
      console.error('❌ Erro ao processar confirmações expiradas:', error);
      throw error;
    }
  }

  /**
   * Processar alertas do sistema
   */
  async processSystemAlerts() {
    try {
      console.log('🚨 Processando alertas do sistema...');

      // Verificar confirmações com muitas tentativas falhadas
      const problematicConfirmations = await DigitalConfirmation.findAll({
        where: {
          status: 'pending',
          attemptCount: {
            [Op.gte]: 3
          }
        },
        include: [
          {
            model: Employee,
            as: 'Employee',
            include: [{ model: Company }]
          }
        ]
      });

      let alertsSent = 0;
      for (const confirmation of problematicConfirmations) {
        if (!confirmation.metadata?.systemAlertSent) {
          await this.sendSystemAlert(confirmation);
          
          await confirmation.update({
            metadata: {
              ...confirmation.metadata,
              systemAlertSent: true,
              systemAlertDate: new Date()
            }
          });
          
          alertsSent++;
        }
      }

      console.log(`🚨 Alertas do sistema enviados: ${alertsSent}`);
      return alertsSent;
    } catch (error) {
      console.error('❌ Erro ao processar alertas do sistema:', error);
      throw error;
    }
  }

  /**
   * Determinar tipo de lembrete baseado nos dias restantes
   */
  getReminderType(daysUntilExpiration) {
    if (daysUntilExpiration <= this.reminderSchedule.URGENT_REMINDER) {
      return 'urgentReminders';
    } else if (daysUntilExpiration <= this.reminderSchedule.SECOND_REMINDER) {
      return 'secondReminders';
    } else if (daysUntilExpiration <= this.reminderSchedule.FIRST_REMINDER) {
      return 'firstReminders';
    }
    return null;
  }

  /**
   * Enviar lembrete de confirmação
   */
  async sendConfirmationReminder(confirmation, reminderType) {
    try {
      const employee = confirmation.Employee;
      const daysUntilExpiration = Math.ceil((confirmation.expiresAt - new Date()) / (1000 * 60 * 60 * 24));
      
      let urgencyLevel = 'normal';
      let subject = '';
      
      switch (reminderType) {
        case 'firstReminders':
          urgencyLevel = 'low';
          subject = `Lembrete: Confirmação Pendente - ${confirmation.type}`;
          break;
        case 'secondReminders':
          urgencyLevel = 'medium';
          subject = `Importante: Confirmação Pendente - ${confirmation.type}`;
          break;
        case 'urgentReminders':
          urgencyLevel = 'high';
          subject = `URGENTE: Confirmação Expira em ${daysUntilExpiration} dia(s) - ${confirmation.type}`;
          break;
      }

      const confirmationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/confirmacao/${confirmation.token}`;
      
      const emailContent = await this.generateReminderEmail({
        employee,
        confirmation,
        daysUntilExpiration,
        urgencyLevel,
        confirmationUrl
      });

      // SISTEMA MIGRADO PARA WHATSAPP - Email desabilitado
      console.log(`⚠️ Lembrete de email desabilitado (migrado para WhatsApp) - ${employee.name} (${reminderType})`);

      // TODO: Implementar lembretes via WhatsApp
      // await whatsappService.sendReminder({
      //   employeePhone: confirmation.whatsappNumber,
      //   subject,
      //   content: emailContent.text
      // });
    } catch (error) {
      console.error('❌ Erro ao enviar lembrete:', error);
      throw error;
    }
  }

  /**
   * Enviar notificação de expiração
   */
  async sendExpirationNotification(confirmation) {
    try {
      const employee = confirmation.Employee;
      const subject = `Confirmação Expirada - ${confirmation.type}`;
      
      const emailContent = await this.generateExpirationEmail({
        employee,
        confirmation
      });

      await emailService.sendEmail({
        to: confirmation.email,
        subject,
        html: emailContent.html,
        text: emailContent.text
      });

      console.log(`⏰ Notificação de expiração enviada para ${employee.name}`);
    } catch (error) {
      console.error('❌ Erro ao enviar notificação de expiração:', error);
      throw error;
    }
  }

  /**
   * Enviar alerta do sistema
   */
  async sendSystemAlert(confirmation) {
    try {
      const employee = confirmation.Employee;
      const company = employee.Company;
      
      // Enviar para administradores da empresa
      const adminEmails = await this.getAdminEmails(company.id);
      
      const subject = `Alerta: Problema com Confirmação Digital - ${employee.name}`;
      
      const emailContent = await this.generateSystemAlertEmail({
        employee,
        confirmation,
        company
      });

      for (const adminEmail of adminEmails) {
        await emailService.sendEmail({
          to: adminEmail,
          subject,
          html: emailContent.html,
          text: emailContent.text
        });
      }

      console.log(`🚨 Alerta do sistema enviado para administradores da empresa ${company.name}`);
    } catch (error) {
      console.error('❌ Erro ao enviar alerta do sistema:', error);
      throw error;
    }
  }

  /**
   * Gerar email de lembrete
   */
  async generateReminderEmail({ employee, confirmation, daysUntilExpiration, urgencyLevel, confirmationUrl }) {
    const urgencyColors = {
      low: '#3B82F6',
      medium: '#F59E0B',
      high: '#EF4444'
    };

    const urgencyTexts = {
      low: 'Lembrete',
      medium: 'Importante',
      high: 'URGENTE'
    };

    const typeTexts = {
      EPI: 'entrega de EPI',
      TRAINING: 'participação em treinamento'
    };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: ${urgencyColors[urgencyLevel]}; color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">${urgencyTexts[urgencyLevel]}</h1>
          <p style="margin: 10px 0 0 0;">Confirmação Digital Pendente</p>
        </div>
        
        <div style="padding: 30px; background-color: #f9f9f9;">
          <h2>Olá, ${employee.name}!</h2>
          
          <p>Você possui uma confirmação digital pendente para <strong>${typeTexts[confirmation.type] || confirmation.type}</strong>.</p>
          
          <div style="background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3>Detalhes da Confirmação:</h3>
            <ul>
              <li><strong>Tipo:</strong> ${confirmation.type}</li>
              <li><strong>Expira em:</strong> ${daysUntilExpiration} dia(s)</li>
              <li><strong>Data de Expiração:</strong> ${confirmation.expiresAt.toLocaleDateString('pt-BR')}</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${confirmationUrl}" 
               style="background-color: ${urgencyColors[urgencyLevel]}; color: white; padding: 15px 30px; 
                      text-decoration: none; border-radius: 5px; font-weight: bold;">
              Confirmar Agora
            </a>
          </div>
          
          <p style="color: #666; font-size: 14px;">
            Se você não conseguir clicar no botão, copie e cole este link no seu navegador:<br>
            <a href="${confirmationUrl}">${confirmationUrl}</a>
          </p>
        </div>
        
        <div style="background-color: #333; color: white; padding: 20px; text-align: center; font-size: 12px;">
          <p>SSESMT - Sistema de Segurança do Trabalho</p>
          <p>Este é um email automático, não responda.</p>
        </div>
      </div>
    `;

    const text = `
      ${urgencyTexts[urgencyLevel]} - Confirmação Digital Pendente
      
      Olá, ${employee.name}!
      
      Você possui uma confirmação digital pendente para ${typeTexts[confirmation.type] || confirmation.type}.
      
      Detalhes:
      - Tipo: ${confirmation.type}
      - Expira em: ${daysUntilExpiration} dia(s)
      - Data de Expiração: ${confirmation.expiresAt.toLocaleDateString('pt-BR')}
      
      Para confirmar, acesse: ${confirmationUrl}
      
      SSESMT - Sistema de Segurança do Trabalho
    `;

    return { html, text };
  }

  /**
   * Gerar email de expiração
   */
  async generateExpirationEmail({ employee, confirmation }) {
    const typeTexts = {
      EPI: 'entrega de EPI',
      TRAINING: 'participação em treinamento'
    };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #EF4444; color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">Confirmação Expirada</h1>
          <p style="margin: 10px 0 0 0;">Ação Necessária</p>
        </div>
        
        <div style="padding: 30px; background-color: #f9f9f9;">
          <h2>Olá, ${employee.name}!</h2>
          
          <p>A confirmação digital para <strong>${typeTexts[confirmation.type] || confirmation.type}</strong> expirou.</p>
          
          <div style="background-color: #FEF2F2; border-left: 4px solid #EF4444; padding: 20px; margin: 20px 0;">
            <h3 style="color: #DC2626; margin-top: 0;">Confirmação Expirada</h3>
            <p>Entre em contato com o departamento de segurança do trabalho para regularizar a situação.</p>
          </div>
          
          <p style="color: #666;">
            Para mais informações, entre em contato com o responsável pela segurança do trabalho em sua empresa.
          </p>
        </div>
        
        <div style="background-color: #333; color: white; padding: 20px; text-align: center; font-size: 12px;">
          <p>SSESMT - Sistema de Segurança do Trabalho</p>
          <p>Este é um email automático, não responda.</p>
        </div>
      </div>
    `;

    const text = `
      Confirmação Expirada
      
      Olá, ${employee.name}!
      
      A confirmação digital para ${typeTexts[confirmation.type] || confirmation.type} expirou.
      
      Entre em contato com o departamento de segurança do trabalho para regularizar a situação.
      
      SSESMT - Sistema de Segurança do Trabalho
    `;

    return { html, text };
  }

  /**
   * Gerar email de alerta do sistema
   */
  async generateSystemAlertEmail({ employee, confirmation, company }) {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #F59E0B; color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">Alerta do Sistema</h1>
          <p style="margin: 10px 0 0 0;">Problema com Confirmação Digital</p>
        </div>
        
        <div style="padding: 30px; background-color: #f9f9f9;">
          <h2>Administrador,</h2>
          
          <p>Foi detectado um problema com a confirmação digital do funcionário <strong>${employee.name}</strong>.</p>
          
          <div style="background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3>Detalhes do Problema:</h3>
            <ul>
              <li><strong>Funcionário:</strong> ${employee.name} (${employee.matricula})</li>
              <li><strong>Tipo de Confirmação:</strong> ${confirmation.type}</li>
              <li><strong>Tentativas Falhadas:</strong> ${confirmation.attemptCount}</li>
              <li><strong>Email:</strong> ${confirmation.email}</li>
              <li><strong>Expira em:</strong> ${confirmation.expiresAt.toLocaleDateString('pt-BR')}</li>
            </ul>
          </div>
          
          <p style="color: #F59E0B; font-weight: bold;">
            Recomenda-se entrar em contato com o funcionário para verificar se está recebendo os emails 
            ou se há algum problema técnico.
          </p>
        </div>
        
        <div style="background-color: #333; color: white; padding: 20px; text-align: center; font-size: 12px;">
          <p>SSESMT - Sistema de Segurança do Trabalho</p>
          <p>Este é um email automático, não responda.</p>
        </div>
      </div>
    `;

    const text = `
      Alerta do Sistema - Problema com Confirmação Digital
      
      Administrador,
      
      Foi detectado um problema com a confirmação digital do funcionário ${employee.name}.
      
      Detalhes:
      - Funcionário: ${employee.name} (${employee.matricula})
      - Tipo: ${confirmation.type}
      - Tentativas Falhadas: ${confirmation.attemptCount}
      - Email: ${confirmation.email}
      - Expira em: ${confirmation.expiresAt.toLocaleDateString('pt-BR')}
      
      Recomenda-se entrar em contato com o funcionário para verificar se está recebendo os emails.
      
      SSESMT - Sistema de Segurança do Trabalho
    `;

    return { html, text };
  }

  /**
   * Obter emails dos administradores da empresa
   */
  async getAdminEmails(companyId) {
    try {
      const { User } = require('../models');
      
      const admins = await User.findAll({
        where: {
          type: ['admin', 'master'],
          status: 'active'
        },
        include: [
          {
            model: Company,
            where: { id: companyId }
          }
        ]
      });

      return admins.map(admin => admin.email);
    } catch (error) {
      console.error('❌ Erro ao buscar emails de administradores:', error);
      return [];
    }
  }

  /**
   * Obter estatísticas de notificações
   */
  async getNotificationStats(companyId = null, unitId = null) {
    try {
      const whereClause = {};
      
      if (companyId) {
        whereClause.CompanyId = companyId;
      }
      
      if (unitId) {
        whereClause.UnitId = unitId;
      }

      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      const stats = {
        total: await DigitalConfirmation.count({ where: whereClause }),
        pending: await DigitalConfirmation.count({ 
          where: { ...whereClause, status: 'pending' } 
        }),
        confirmed: await DigitalConfirmation.count({ 
          where: { ...whereClause, status: 'confirmed' } 
        }),
        expired: await DigitalConfirmation.count({ 
          where: { ...whereClause, status: 'expired' } 
        }),
        last30Days: await DigitalConfirmation.count({
          where: {
            ...whereClause,
            createdAt: { [Op.gte]: thirtyDaysAgo }
          }
        })
      };

      return stats;
    } catch (error) {
      console.error('❌ Erro ao obter estatísticas:', error);
      throw error;
    }
  }
}

module.exports = new NotificationService();
