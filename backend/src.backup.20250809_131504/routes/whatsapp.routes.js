const express = require('express');
const router = express.Router();
const whatsappService = require('../services/whatsappService');
const { authenticateToken } = require('../middleware/auth');

// Middleware para verificar se o usuário é admin ou master
const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Usuário não autenticado'
    });
  }

  if (!['admin', 'master'].includes(req.user.type)) {
    return res.status(403).json({
      success: false,
      message: 'Acesso negado. Apenas administradores podem acessar esta funcionalidade.'
    });
  }

  next();
};

/**
 * @route GET /api/whatsapp/config
 * @desc Obter configurações do WhatsApp
 * @access Private (Admin/Master only)
 */
router.get('/config', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const status = whatsappService.getStatus();
    
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('Erro ao obter configurações do WhatsApp:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

/**
 * @route POST /api/whatsapp/config
 * @desc Salvar configurações do WhatsApp
 * @access Private (Admin/Master only)
 */
router.post('/config', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { baseURL, instanceName, apiKey } = req.body;

    // Validações básicas
    if (!baseURL || !instanceName || !apiKey) {
      return res.status(400).json({
        success: false,
        message: 'Todos os campos são obrigatórios'
      });
    }

    // Atualizar variáveis de ambiente (em produção, isso seria salvo no banco)
    process.env.EVOLUTION_API_URL = baseURL;
    process.env.EVOLUTION_INSTANCE_NAME = instanceName;
    process.env.EVOLUTION_API_KEY = apiKey;

    // Reinicializar o serviço
    await whatsappService.initialize();

    res.json({
      success: true,
      message: 'Configurações salvas com sucesso'
    });
  } catch (error) {
    console.error('Erro ao salvar configurações do WhatsApp:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

/**
 * @route POST /api/whatsapp/test
 * @desc Testar envio de WhatsApp
 * @access Private (Admin/Master only)
 */
router.post('/test', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({
        success: false,
        message: 'Número de telefone é obrigatório'
      });
    }

    const result = await whatsappService.testConfiguration(phone);

    if (result.success) {
      res.json({
        success: true,
        message: 'Mensagem de teste enviada com sucesso',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Erro ao enviar mensagem de teste',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Erro no teste de WhatsApp:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

/**
 * @route GET /api/whatsapp/status
 * @desc Verificar status da instância WhatsApp
 * @access Private (Admin/Master only)
 */
router.get('/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    console.log('🔍 Usuário autenticado:', {
      id: req.user.id,
      email: req.user.email,
      type: req.user.type,
      companyId: req.user.companyId,
      unitId: req.user.unitId
    });

    const { instanceName } = req.query;
    const status = await whatsappService.getInstanceStatus(instanceName || "ssesmt-prod");

    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('Erro ao verificar status da instância:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao verificar status da instância'
    });
  }
});

/**
 * @route POST /api/whatsapp/connect
 * @desc Conectar instância WhatsApp
 * @access Private (Admin/Master only)
 */
router.post("/connect", authenticateToken, requireAdmin, async (req, res) => {
  try {
    console.log('🔍 Usuário autenticado:', {
      id: req.user.id,
      email: req.user.email,
      type: req.user.type,
      companyId: req.user.companyId,
      unitId: req.user.unitId
    });

    const { instanceName } = req.body;
    const result = await whatsappService.connectInstance(instanceName || "ssesmt-prod");

    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.error || "Erro ao conectar instância"
      });
    }
  } catch (error) {
    console.error("❌ Erro ao conectar instância:", error);
    res.status(500).json({
      success: false,
      message: "Erro interno do servidor"
    });
  }
});

/**
 * @route POST /api/whatsapp/disconnect
 * @desc Desconectar instância WhatsApp
 * @access Private (Admin/Master only)
 */
router.post("/disconnect", authenticateToken, requireAdmin, async (req, res) => {
  try {
    console.log('🔍 Usuário autenticado:', {
      id: req.user.id,
      email: req.user.email,
      type: req.user.type,
      companyId: req.user.companyId,
      unitId: req.user.unitId
    });

    const { instanceName } = req.body;
    const result = await whatsappService.disconnectInstance(instanceName || "ssesmt-prod");

    if (result.success) {
      res.json({
        success: true,
        message: result.message
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.error || "Erro ao desconectar instância"
      });
    }
  } catch (error) {
    console.error("❌ Erro ao desconectar instância:", error);
    res.status(500).json({
      success: false,
      message: "Erro interno do servidor"
    });
  }
});

/**
 * @route POST /api/whatsapp/webhook
 * @desc Webhook para receber eventos da Evolution API
 * @access Public (webhook)
 */
router.post('/webhook', async (req, res) => {
  try {
    console.log('📱 Webhook WhatsApp recebido:', req.body);
    
    // Aqui você pode processar os eventos recebidos da Evolution API
    // Por exemplo: status de entrega, mensagens recebidas, etc.
    
    res.status(200).json({
      success: true,
      message: 'Webhook processado'
    });
  } catch (error) {
    console.error('Erro no webhook WhatsApp:', error);
    res.status(500).json({
      success: false,
      message: 'Erro no webhook'
    });
  }
});

/**
 * @route POST /api/whatsapp/send
 * @desc Enviar mensagem WhatsApp (uso interno)
 * @access Private
 */
router.post('/send', authenticateToken, async (req, res) => {
  try {
    const { phone, message } = req.body;

    if (!phone || !message) {
      return res.status(400).json({
        success: false,
        message: 'Telefone e mensagem são obrigatórios'
      });
    }

    const result = await whatsappService.sendTextMessage({
      phone,
      message
    });

    if (result.success) {
      res.json({
        success: true,
        message: 'Mensagem enviada com sucesso',
        data: result
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Erro ao enviar mensagem',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Erro ao enviar mensagem WhatsApp:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

/**
 * @route GET /api/whatsapp/diagnose
 * @desc Diagnóstico completo da Evolution API
 * @access Private (Admin/Master only)
 */
router.get('/diagnose', authenticateToken, requireAdmin, async (req, res) => {
  try {
    console.log('🔍 [DIAGNÓSTICO] Iniciando diagnóstico completo da Evolution API...');

    const diagnosis = await whatsappService.fullDiagnosis();

    res.json({
      success: true,
      message: 'Diagnóstico completo realizado',
      data: diagnosis
    });
  } catch (error) {
    console.error('❌ Erro no diagnóstico:', error);
    res.status(500).json({
      success: false,
      message: 'Erro no diagnóstico',
      error: error.message
    });
  }
});

/**
 * @route POST /api/whatsapp/test-employee-creation
 * @desc Simular criação de colaborador e envio de WhatsApp
 * @access Private (Admin/Master only)
 */
router.post('/test-employee-creation', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { employeeData } = req.body;

    console.log('🧪 [TESTE] Simulando criação de colaborador e envio WhatsApp...');

    const result = await whatsappService.testEmployeeCreationFlow(employeeData);

    res.json({
      success: true,
      message: 'Teste de criação de colaborador realizado',
      data: result
    });
  } catch (error) {
    console.error('❌ Erro no teste:', error);
    res.status(500).json({
      success: false,
      message: 'Erro no teste',
      error: error.message
    });
  }
});

module.exports = router;
