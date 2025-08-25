const express = require('express');
const router = express.Router();
const caepiController = require('../controllers/caepi.controller');
const { authenticate } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimiting');

// Aplicar middleware de autenticação em todas as rotas
router.use(authenticate);

// Rate limiting já aplicado globalmente no server.js

/**
 * @route GET /api/caepi/search/:ca
 * @desc Busca um certificado por número do CA
 * @access Private
 */
router.get('/search/:ca', caepiController.searchCertificate);

/**
 * @route GET /api/caepi/validate/:ca
 * @desc Valida um certificado por número do CA
 * @access Private
 */
router.get('/validate/:ca', caepiController.validateCertificate);

/**
 * @route GET /api/caepi/validate-company-equipments
 * @desc Valida todos os EPIs cadastrados da empresa
 * @access Private
 */
router.get('/validate-company-equipments', caepiController.validateCompanyEquipments);

/**
 * @route POST /api/caepi/force-update
 * @desc Força atualização manual dos dados CAEPI (apenas admins)
 * @access Private (Admin only)
 */
router.post('/force-update', caepiController.forceUpdate);

/**
 * @route GET /api/caepi/status
 * @desc Retorna status do sistema CAEPI
 * @access Private
 */
router.get('/status', caepiController.getStatus);

/**
 * @route GET /api/caepi/certificates
 * @desc Busca certificados com filtros
 * @access Private
 */
router.get('/certificates', caepiController.searchCertificates);

module.exports = router;
