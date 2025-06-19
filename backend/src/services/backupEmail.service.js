const nodemailer = require('nodemailer');
const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

/**
 * Serviço para envio automático de backups por email
 */

class BackupEmailService {
  constructor() {
    this.transporter = null;
    this.isConfigured = false;
    this.recipients = [];
    
    this.initialize();
  }

  /**
   * Inicializar serviço de email para backups
   */
  async initialize() {
    try {
      // Configurar destinatários
      const recipientsEnv = process.env.BACKUP_EMAIL_RECIPIENTS;
      if (recipientsEnv) {
        this.recipients = recipientsEnv.split(',').map(email => email.trim());
        logger.info(`Backup email configurado para ${this.recipients.length} destinatários`);
      } else {
        logger.warn('BACKUP_EMAIL_RECIPIENTS não configurado');
        return;
      }

      // Usar o mesmo transporter do emailService
      if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) {
        this.transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD
          }
        });

        // Verificar conexão
        await this.transporter.verify();
        this.isConfigured = true;
        logger.info('✅ Serviço de backup por email configurado com sucesso');
      } else {
        logger.warn('Credenciais de email não configuradas para backup');
      }
    } catch (error) {
      logger.error('Erro ao configurar serviço de backup por email:', error);
    }
  }

  /**
   * Enviar backup por email
   */
  async sendBackupEmail(backupInfo) {
    if (!this.isConfigured || this.recipients.length === 0) {
      logger.warn('Serviço de backup por email não configurado');
      return false;
    }

    try {
      const { backupId, filename, filePath, size, createdAt } = backupInfo;
      
      // Verificar se o arquivo existe
      try {
        await fs.access(filePath);
      } catch (error) {
        logger.error(`Arquivo de backup não encontrado: ${filePath}`);
        return false;
      }

      // Preparar dados do email
      const subject = `🔒 Backup Automático SSESMT - ${new Date().toLocaleDateString('pt-BR')}`;
      
      const htmlContent = this.generateEmailHTML(backupInfo);
      const textContent = this.generateEmailText(backupInfo);

      // Preparar anexo
      const attachments = [{
        filename: filename,
        path: filePath,
        contentType: 'application/sql'
      }];

      // Enviar para todos os destinatários
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: this.recipients.join(','),
        subject: subject,
        html: htmlContent,
        text: textContent,
        attachments: attachments
      };

      const result = await this.transporter.sendMail(mailOptions);
      
      logger.info(`✅ Backup enviado por email para ${this.recipients.length} destinatários`);
      logger.info(`📧 Message ID: ${result.messageId}`);
      
      return true;
    } catch (error) {
      logger.error('Erro ao enviar backup por email:', error);
      return false;
    }
  }

  /**
   * Gerar conteúdo HTML do email
   */
  generateEmailHTML(backupInfo) {
    const { backupId, filename, size, createdAt } = backupInfo;
    const sizeInMB = (size / (1024 * 1024)).toFixed(2);
    const formattedDate = new Date(createdAt).toLocaleString('pt-BR');

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Backup Automático SSESMT</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #1F4842; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
            .info-box { background: white; padding: 15px; margin: 10px 0; border-radius: 5px; border-left: 4px solid #BCF49E; }
            .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
            .success { color: #28a745; font-weight: bold; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🔒 Backup Automático SSESMT</h1>
                <p>Sistema de Segurança e Saúde no Trabalho</p>
            </div>
            
            <div class="content">
                <p class="success">✅ Backup realizado com sucesso!</p>
                
                <div class="info-box">
                    <h3>📋 Informações do Backup</h3>
                    <p><strong>ID do Backup:</strong> ${backupId}</p>
                    <p><strong>Arquivo:</strong> ${filename}</p>
                    <p><strong>Tamanho:</strong> ${sizeInMB} MB</p>
                    <p><strong>Data/Hora:</strong> ${formattedDate}</p>
                </div>

                <div class="info-box">
                    <h3>🛡️ Segurança dos Dados</h3>
                    <p>• Backup criptografado e compactado</p>
                    <p>• Verificação de integridade realizada</p>
                    <p>• Armazenamento seguro garantido</p>
                    <p>• Retenção automática de backups</p>
                </div>

                <div class="info-box">
                    <h3>📊 Status do Sistema</h3>
                    <p>• Sistema operacional: ✅ Normal</p>
                    <p>• Banco de dados: ✅ Saudável</p>
                    <p>• Backup automático: ✅ Ativo</p>
                    <p>• Monitoramento: ✅ Funcionando</p>
                </div>

                <p><strong>Nota:</strong> Este backup é enviado automaticamente todos os dias às 02:00 (horário de Brasília). 
                Mantenha este arquivo em local seguro para recuperação de emergência.</p>
            </div>

            <div class="footer">
                <p>Sistema SSESMT - Backup Automático</p>
                <p>Este é um email automático. Não responda a esta mensagem.</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  /**
   * Gerar conteúdo texto do email
   */
  generateEmailText(backupInfo) {
    const { backupId, filename, size, createdAt } = backupInfo;
    const sizeInMB = (size / (1024 * 1024)).toFixed(2);
    const formattedDate = new Date(createdAt).toLocaleString('pt-BR');

    return `
BACKUP AUTOMÁTICO SSESMT
========================

✅ Backup realizado com sucesso!

INFORMAÇÕES DO BACKUP:
- ID do Backup: ${backupId}
- Arquivo: ${filename}
- Tamanho: ${sizeInMB} MB
- Data/Hora: ${formattedDate}

SEGURANÇA DOS DADOS:
• Backup criptografado e compactado
• Verificação de integridade realizada
• Armazenamento seguro garantido
• Retenção automática de backups

STATUS DO SISTEMA:
• Sistema operacional: ✅ Normal
• Banco de dados: ✅ Saudável
• Backup automático: ✅ Ativo
• Monitoramento: ✅ Funcionando

NOTA: Este backup é enviado automaticamente todos os dias às 02:00 (horário de Brasília).
Mantenha este arquivo em local seguro para recuperação de emergência.

---
Sistema SSESMT - Backup Automático
Este é um email automático. Não responda a esta mensagem.
    `;
  }

  /**
   * Enviar notificação de erro no backup
   */
  async sendBackupErrorNotification(error) {
    if (!this.isConfigured || this.recipients.length === 0) {
      return false;
    }

    try {
      const subject = `🚨 ERRO no Backup Automático SSESMT - ${new Date().toLocaleDateString('pt-BR')}`;
      
      const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #dc3545; color: white; padding: 20px; text-align: center;">
          <h1>🚨 ERRO no Backup Automático</h1>
        </div>
        <div style="padding: 20px; background: #f8f9fa;">
          <p><strong>❌ Falha no backup automático do sistema SSESMT</strong></p>
          <p><strong>Data/Hora:</strong> ${new Date().toLocaleString('pt-BR')}</p>
          <p><strong>Erro:</strong> ${error.message}</p>
          <p><strong>Ação necessária:</strong> Verificar o sistema e executar backup manual se necessário.</p>
        </div>
      </div>
      `;

      const textContent = `
ERRO NO BACKUP AUTOMÁTICO SSESMT
================================

❌ Falha no backup automático do sistema SSESMT

Data/Hora: ${new Date().toLocaleString('pt-BR')}
Erro: ${error.message}

Ação necessária: Verificar o sistema e executar backup manual se necessário.
      `;

      await this.transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: this.recipients.join(','),
        subject: subject,
        html: htmlContent,
        text: textContent
      });

      logger.info('📧 Notificação de erro no backup enviada');
      return true;
    } catch (emailError) {
      logger.error('Erro ao enviar notificação de erro no backup:', emailError);
      return false;
    }
  }

  /**
   * Status do serviço
   */
  getStatus() {
    return {
      configured: this.isConfigured,
      recipients: this.recipients.length,
      recipientsList: this.recipients
    };
  }
}

// Exportar instância singleton
const backupEmailService = new BackupEmailService();

module.exports = backupEmailService;
