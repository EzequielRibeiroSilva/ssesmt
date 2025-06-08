const express = require('express');
const auditController = require('../controllers/audit.controller');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Todas as rotas de auditoria requerem autenticação
router.use(authenticate);

/**
 * @route GET /api/audit/logs
 * @desc Obter logs de auditoria com filtros
 * @access Private
 * @query {number} page - Página (default: 1)
 * @query {number} limit - Itens por página (default: 50, max: 100)
 * @query {string} startDate - Data inicial (ISO string)
 * @query {string} endDate - Data final (ISO string)
 * @query {string} action - Filtrar por ação específica
 * @query {string} resourceType - Filtrar por tipo de recurso
 * @query {string} userId - Filtrar por usuário específico
 * @query {string} search - Busca textual em descrição, recurso e usuário
 */
router.get('/logs', auditController.getAuditLogs);

/**
 * @route GET /api/audit/stats
 * @desc Obter estatísticas de auditoria
 * @access Private
 * @query {number} period - Período em dias (default: 30)
 */
router.get('/stats', auditController.getAuditStats);

/**
 * @route GET /api/audit/logs/:id
 * @desc Obter detalhes de um log específico
 * @access Private
 */
router.get('/logs/:id', auditController.getAuditLogDetails);

module.exports = router;
