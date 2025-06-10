const emailService = require('../services/emailService');
const AuditService = require('../services/auditService');

/**
 * Obter status/configuração atual do email
 */
exports.getEmailConfig = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem acessar configurações de email.'
      });
    }

    const status = emailService.getStatus();
    
    return res.status(200).json({
      success: true,
      data: {
        isConfigured: status.isConfigured,
        service: status.service,
        host: status.host,
        port: status.port,
        user: status.user, // Já vem mascarado do service
        // Não retornar senha por segurança
        secure: process.env.SMTP_SECURE === 'true'
      }
    });
  } catch (error) {
    console.error('❌ Erro ao obter configuração de email:', error);
    next(error);
  }
};

/**
 * Atualizar configurações de email
 */
exports.updateEmailConfig = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem configurar email.'
      });
    }

    const { service, host, port, secure, user, password } = req.body;

    // Validações básicas
    if (!service || !host || !port || !user || !password) {
      return res.status(400).json({
        success: false,
        message: 'Todos os campos são obrigatórios'
      });
    }

    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(user)) {
      return res.status(400).json({
        success: false,
        message: 'Email inválido'
      });
    }

    // Validar porta
    const portNumber = parseInt(port);
    if (isNaN(portNumber) || portNumber < 1 || portNumber > 65535) {
      return res.status(400).json({
        success: false,
        message: 'Porta deve ser um número entre 1 e 65535'
      });
    }

    // Atualizar variáveis de ambiente (temporariamente)
    process.env.EMAIL_SERVICE = service;
    process.env.SMTP_HOST = host;
    process.env.SMTP_PORT = port.toString();
    process.env.SMTP_SECURE = secure ? 'true' : 'false';
    process.env.EMAIL_USER = user;
    process.env.EMAIL_PASSWORD = password;

    // Reinicializar o serviço de email
    await emailService.initialize();

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'UPDATE_EMAIL_CONFIG',
      resourceType: 'SYSTEM',
      description: `Configurações de email atualizadas para ${user.replace(/(.{2}).*(@.*)/, '$1***$2')}`,
      newValues: { service, host, port, secure, user: user.replace(/(.{2}).*(@.*)/, '$1***$2') },
      req,
      success: true
    });

    return res.status(200).json({
      success: true,
      message: 'Configurações de email atualizadas com sucesso',
      data: {
        isConfigured: emailService.getStatus().isConfigured
      }
    });
  } catch (error) {
    console.error('❌ Erro ao atualizar configuração de email:', error);
    
    // Log de auditoria para falha
    try {
      await AuditService.log({
        user: req.user,
        action: 'UPDATE_EMAIL_CONFIG',
        resourceType: 'SYSTEM',
        description: 'Falha ao atualizar configurações de email',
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
 * Testar configurações de email
 */
exports.testEmailConfig = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem testar configurações de email.'
      });
    }

    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email é obrigatório para teste'
      });
    }

    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Email inválido'
      });
    }

    // Testar configuração
    const result = await emailService.testConfiguration(email);

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'TEST_EMAIL_CONFIG',
      resourceType: 'SYSTEM',
      description: `Teste de email enviado para ${email}`,
      req,
      success: result.success
    });

    if (result.success) {
      return res.status(200).json({
        success: true,
        message: 'Email de teste enviado com sucesso',
        data: result
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'Falha no teste de email',
        error: result.error
      });
    }
  } catch (error) {
    console.error('❌ Erro no teste de email:', error);
    
    // Log de auditoria para falha
    try {
      await AuditService.log({
        user: req.user,
        action: 'TEST_EMAIL_CONFIG',
        resourceType: 'SYSTEM',
        description: 'Falha no teste de configuração de email',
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
 * Obter estatísticas de emails enviados
 */
exports.getEmailStats = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem ver estatísticas de email.'
      });
    }

    // Por enquanto, retornar estatísticas básicas
    // No futuro, podemos implementar um log de emails enviados
    const stats = {
      configured: emailService.getStatus().isConfigured,
      service: emailService.getStatus().service,
      lastTest: null, // Implementar se necessário
      totalSent: 0, // Implementar se necessário
      totalFailed: 0 // Implementar se necessário
    };

    return res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('❌ Erro ao obter estatísticas de email:', error);
    next(error);
  }
};

/**
 * Verificar conectividade SMTP
 */
exports.verifyConnection = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem verificar conexão SMTP.'
      });
    }

    const isConnected = await emailService.verifyConnection();

    return res.status(200).json({
      success: true,
      data: {
        connected: isConnected,
        timestamp: new Date()
      }
    });
  } catch (error) {
    console.error('❌ Erro ao verificar conexão SMTP:', error);
    
    return res.status(200).json({
      success: true,
      data: {
        connected: false,
        error: error.message,
        timestamp: new Date()
      }
    });
  }
};
