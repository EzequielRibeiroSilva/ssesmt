const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs').promises;

class EmailService {
  constructor() {
    this.transporter = null;
    this.isConfigured = false;
    this.config = {
      service: process.env.EMAIL_SERVICE || 'gmail',
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true' || false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    };
    
    this.initialize();
  }

  /**
   * Inicializar configuração do email
   */
  async initialize() {
    try {
      console.log('📧 Inicializando serviço de email...');
      
      // Verificar se as credenciais estão configuradas
      if (!this.config.auth.user || !this.config.auth.pass) {
        console.warn('⚠️ Credenciais de email não configuradas. Serviço em modo de desenvolvimento.');
        return;
      }

      // Criar transporter
      this.transporter = nodemailer.createTransport({
        service: this.config.service,
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure,
        auth: this.config.auth,
        tls: {
          rejectUnauthorized: false
        }
      });

      // Verificar conexão
      await this.verifyConnection();
      this.isConfigured = true;
      
      console.log('✅ Serviço de email configurado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao inicializar serviço de email:', error.message);
      this.isConfigured = false;
    }
  }

  /**
   * Verificar conexão com servidor SMTP
   */
  async verifyConnection() {
    if (!this.transporter) {
      throw new Error('Transporter não configurado');
    }

    try {
      await this.transporter.verify();
      console.log('✅ Conexão SMTP verificada com sucesso');
      return true;
    } catch (error) {
      console.error('❌ Erro na verificação SMTP:', error.message);
      throw error;
    }
  }

  /**
   * Enviar email de confirmação
   * @param {Object} options - Opções do email
   * @param {string} options.to - Email destinatário
   * @param {string} options.subject - Assunto
   * @param {string} options.html - Conteúdo HTML
   * @param {string} options.text - Conteúdo texto
   * @returns {Promise<Object>} Resultado do envio
   */
  async sendEmail({ to, subject, html, text }) {
    try {
      if (!this.isConfigured) {
        console.warn('⚠️ Serviço de email não configurado. Simulando envio...');
        return this.simulateEmailSend({ to, subject, html, text });
      }

      console.log(`📤 Enviando email para: ${to}`);
      
      const mailOptions = {
        from: {
          name: 'SSESMT - Sistema de Segurança',
          address: this.config.auth.user
        },
        to,
        subject,
        html,
        text: text || this.stripHtml(html)
      };

      const result = await this.transporter.sendMail(mailOptions);
      
      console.log('✅ Email enviado com sucesso:', result.messageId);
      
      return {
        success: true,
        messageId: result.messageId,
        response: result.response,
        sentAt: new Date()
      };
    } catch (error) {
      console.error('❌ Erro ao enviar email:', error);
      
      return {
        success: false,
        error: error.message,
        code: error.code,
        sentAt: new Date()
      };
    }
  }

  /**
   * Simular envio de email para desenvolvimento
   */
  simulateEmailSend({ to, subject, html, text }) {
    console.log('🔧 MODO DESENVOLVIMENTO - Simulando envio de email:');
    console.log(`Para: ${to}`);
    console.log(`Assunto: ${subject}`);
    console.log(`Conteúdo: ${text || this.stripHtml(html)}`);
    
    return {
      success: true,
      messageId: `dev-${Date.now()}`,
      response: 'Simulated email send',
      sentAt: new Date(),
      isDevelopment: true
    };
  }

  /**
   * Remover tags HTML do texto
   */
  stripHtml(html) {
    if (!html) return '';
    return html.replace(/<[^>]*>/g, '').trim();
  }

  /**
   * Enviar email de confirmação de EPI
   */
  async sendEpiConfirmationEmail({ 
    employeeEmail, 
    employeeName, 
    equipmentDescription, 
    confirmationToken, 
    companyName,
    unitName 
  }) {
    const confirmationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/confirmacao/${confirmationToken}`;
    
    const subject = `Confirmação de Entrega de EPI - ${equipmentDescription}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Confirmação de Entrega de EPI</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #1F4842; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { 
            display: inline-block; 
            background: #BCF49E; 
            color: #1F4842; 
            padding: 12px 24px; 
            text-decoration: none; 
            border-radius: 5px; 
            font-weight: bold;
            margin: 20px 0;
          }
          .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
          .warning { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🛡️ SSESMT</h1>
            <h2>Confirmação de Entrega de EPI</h2>
          </div>
          
          <div class="content">
            <p><strong>Olá, ${employeeName}!</strong></p>
            
            <p>Você recebeu este email para confirmar o recebimento do seguinte EPI:</p>
            
            <div style="background: white; padding: 15px; border-radius: 5px; margin: 15px 0;">
              <strong>📦 EPI:</strong> ${equipmentDescription}<br>
              <strong>🏢 Empresa:</strong> ${companyName}<br>
              ${unitName ? `<strong>🏭 Unidade:</strong> ${unitName}<br>` : ''}
              <strong>📅 Data:</strong> ${new Date().toLocaleDateString('pt-BR')}
            </div>
            
            <div class="warning">
              <strong>⚠️ Importante:</strong> Esta confirmação é obrigatória para fins de compliance e segurança do trabalho.
            </div>
            
            <p>Para confirmar o recebimento, clique no botão abaixo:</p>
            
            <div style="text-align: center;">
              <a href="${confirmationUrl}" class="button">
                ✅ Confirmar Recebimento
              </a>
            </div>
            
            <p><small>Ou acesse o link: <a href="${confirmationUrl}">${confirmationUrl}</a></small></p>
            
            <div class="warning">
              <strong>🔒 Segurança:</strong> Este link é válido por 7 dias e é único para você. Não compartilhe com outras pessoas.
              <br><strong>📋 Confirmação:</strong> Você precisará informar sua matrícula para validar a operação.
            </div>
          </div>
          
          <div class="footer">
            <p>Este email foi enviado automaticamente pelo sistema SSESMT.</p>
            <p>Em caso de dúvidas, entre em contato com o setor de Segurança do Trabalho.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return await this.sendEmail({
      to: employeeEmail,
      subject,
      html
    });
  }

  /**
   * Enviar email de confirmação de treinamento
   */
  async sendTrainingConfirmationEmail({ 
    employeeEmail, 
    employeeName, 
    trainingName, 
    confirmationToken, 
    companyName,
    unitName,
    trainingDate 
  }) {
    const confirmationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/confirmacao/${confirmationToken}`;
    
    const subject = `Confirmação de Participação em Treinamento - ${trainingName}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Confirmação de Participação em Treinamento</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #1F4842; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { 
            display: inline-block; 
            background: #BCF49E; 
            color: #1F4842; 
            padding: 12px 24px; 
            text-decoration: none; 
            border-radius: 5px; 
            font-weight: bold;
            margin: 20px 0;
          }
          .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
          .warning { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎓 SSESMT</h1>
            <h2>Confirmação de Participação em Treinamento</h2>
          </div>
          
          <div class="content">
            <p><strong>Olá, ${employeeName}!</strong></p>
            
            <p>Você recebeu este email para confirmar sua participação no seguinte treinamento:</p>
            
            <div style="background: white; padding: 15px; border-radius: 5px; margin: 15px 0;">
              <strong>📚 Treinamento:</strong> ${trainingName}<br>
              <strong>🏢 Empresa:</strong> ${companyName}<br>
              ${unitName ? `<strong>🏭 Unidade:</strong> ${unitName}<br>` : ''}
              <strong>📅 Data do Treinamento:</strong> ${new Date(trainingDate).toLocaleDateString('pt-BR')}
            </div>
            
            <div class="warning">
              <strong>⚠️ Importante:</strong> Esta confirmação é obrigatória para validar sua participação e emissão de certificado.
            </div>
            
            <p>Para confirmar sua participação, clique no botão abaixo:</p>
            
            <div style="text-align: center;">
              <a href="${confirmationUrl}" class="button">
                ✅ Confirmar Participação
              </a>
            </div>
            
            <p><small>Ou acesse o link: <a href="${confirmationUrl}">${confirmationUrl}</a></small></p>
            
            <div class="warning">
              <strong>🔒 Segurança:</strong> Este link é válido por 7 dias e é único para você. Não compartilhe com outras pessoas.
              <br><strong>📋 Confirmação:</strong> Você precisará informar sua matrícula para validar a operação.
            </div>
          </div>
          
          <div class="footer">
            <p>Este email foi enviado automaticamente pelo sistema SSESMT.</p>
            <p>Em caso de dúvidas, entre em contato com o setor de Segurança do Trabalho.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return await this.sendEmail({
      to: employeeEmail,
      subject,
      html
    });
  }

  /**
   * Testar configuração de email
   */
  async testConfiguration(testEmail) {
    try {
      const result = await this.sendEmail({
        to: testEmail,
        subject: 'Teste de Configuração SSESMT',
        html: `
          <h2>✅ Teste de Email SSESMT</h2>
          <p>Se você recebeu este email, a configuração está funcionando corretamente!</p>
          <p><strong>Data/Hora:</strong> ${new Date().toLocaleString('pt-BR')}</p>
        `
      });

      return result;
    } catch (error) {
      console.error('❌ Erro no teste de email:', error);
      throw error;
    }
  }

  /**
   * Obter status do serviço
   */
  getStatus() {
    return {
      isConfigured: this.isConfigured,
      service: this.config.service,
      host: this.config.host,
      port: this.config.port,
      user: this.config.auth.user ? this.config.auth.user.replace(/(.{2}).*(@.*)/, '$1***$2') : null
    };
  }
}

// Exportar instância singleton
module.exports = new EmailService();
