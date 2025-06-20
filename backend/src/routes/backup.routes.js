const express = require('express');
const router = express.Router();
const backupService = require('../services/backup.service');
const { authenticateToken, requireMasterUser } = require('../middleware/auth');

// Middleware para verificar se é usuário master
router.use(authenticateToken);
router.use(requireMasterUser);

// GET /api/backup/status - Status do serviço de backup automático
router.get('/status', async (req, res) => {
  try {
    const status = await backupService.getStatus();
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('Erro ao obter status do backup:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao obter status do backup',
      error: error.message
    });
  }
});

// GET /api/backup/list - Listar backups disponíveis com paginação
router.get('/list', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const backups = await backupService.listBackupsForAPI(parseInt(page), parseInt(limit));
    res.json({
      success: true,
      data: backups
    });
  } catch (error) {
    console.error('Erro ao listar backups:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao listar backups',
      error: error.message
    });
  }
});

// POST /api/backup/create - Criar backup manual
router.post('/create', async (req, res) => {
  try {
    const { reason = 'manual' } = req.body;

    console.log(`🔄 Usuário ${req.user.email} solicitou backup manual`);

    const result = await backupService.createFullBackup(reason);

    res.json({
      success: true,
      message: 'Backup criado com sucesso',
      data: result
    });
  } catch (error) {
    console.error('Erro ao criar backup:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao criar backup',
      error: error.message
    });
  }
});

module.exports = router;
