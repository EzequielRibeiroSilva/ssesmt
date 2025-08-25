const express = require('express');
const router = express.Router();
const keyManagementService = require('../services/keyManagement.service');
const { authenticateToken, requireMasterUser } = require('../middleware/auth');
const { suspiciousActivityDetector } = require('../middleware/rateLimiting');
const AuditService = require('../services/auditService');

// Middleware para verificar se é usuário master
router.use(authenticateToken);
router.use(requireMasterUser);

// GET /api/key-management/status - Obter status atual das chaves
router.get('/status', async (req, res) => {
  try {
    const status = await keyManagementService.getKeysStatus();
    
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('Erro ao obter status das chaves:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao obter status das chaves',
      error: error.message
    });
  }
});

// GET /api/key-management/history - Obter histórico de rotações
router.get('/history', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const history = await keyManagementService.getRotationHistory(
      parseInt(page),
      parseInt(limit)
    );
    
    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    console.error('Erro ao obter histórico de rotações:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao obter histórico de rotações',
      error: error.message
    });
  }
});

// POST /api/key-management/rotate - Rotacionar chaves de segurança
router.post('/rotate', suspiciousActivityDetector, async (req, res) => {
  try {
    const { keyTypes = ['jwt', 'encryption'] } = req.body;
    const userId = req.user.id;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    // Validar tipos de chave
    const validKeyTypes = ['jwt', 'encryption'];
    const invalidTypes = keyTypes.filter(type => !validKeyTypes.includes(type));
    
    if (invalidTypes.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Tipos de chave inválidos: ${invalidTypes.join(', ')}`
      });
    }

    console.log(`🔄 Usuário ${req.user.email} solicitou rotação de chaves: ${keyTypes.join(', ')}`);

    // Log de auditoria - início da operação
    await AuditService.log({
      userId,
      action: 'KEY_ROTATION_START',
      resource: 'security_keys',
      details: {
        keyTypes,
        ipAddress,
        userAgent
      },
      ipAddress,
      userAgent
    });

    const result = await keyManagementService.rotateKeys(
      userId,
      keyTypes,
      ipAddress,
      userAgent
    );

    // Log de auditoria - sucesso
    await AuditService.log({
      userId,
      action: 'KEY_ROTATION_SUCCESS',
      resource: 'security_keys',
      details: {
        rotationId: result.rotationId,
        executionTime: result.executionTime,
        keysRotated: result.keysRotated
      },
      ipAddress,
      userAgent
    });

    res.json({
      success: true,
      message: 'Chaves rotacionadas com sucesso',
      data: result
    });
  } catch (error) {
    console.error('Erro ao rotacionar chaves:', error);

    // Log de auditoria - erro
    await AuditService.log({
      userId: req.user.id,
      action: 'KEY_ROTATION_ERROR',
      resource: 'security_keys',
      details: {
        error: error.message,
        keyTypes: req.body.keyTypes
      },
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent')
    });

    res.status(500).json({
      success: false,
      message: 'Erro ao rotacionar chaves',
      error: error.message
    });
  }
});

// POST /api/key-management/validate - Validar chaves atuais
router.post('/validate', async (req, res) => {
  try {
    const validations = await keyManagementService.validateNewKeys(
      process.env.JWT_SECRET,
      process.env.ENCRYPTION_KEY
    );

    res.json({
      success: true,
      message: 'Validação concluída',
      data: validations
    });
  } catch (error) {
    console.error('Erro ao validar chaves:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao validar chaves',
      error: error.message
    });
  }
});

module.exports = router;
