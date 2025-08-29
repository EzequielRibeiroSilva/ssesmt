const express = require('express');
const router = express.Router();
const examTypeController = require('../controllers/examType.controller');
const { authenticateToken, authorize } = require('../middleware/auth');

// Middleware de autenticação para todas as rotas
router.use(authenticateToken);

/**
 * @route GET /api/exam-types
 * @desc Listar tipos de exames (padrão + customizados da empresa)
 * @access Private (todos os usuários autenticados)
 */
router.get('/', examTypeController.getExamTypes);

/**
 * @route POST /api/exam-types
 * @desc Criar novo tipo de exame customizado
 * @access Private (common, admin, master)
 */
router.post('/',
  authorize('common', 'admin', 'master'),
  examTypeController.createExamType
);

/**
 * @route PUT /api/exam-types/:id
 * @desc Atualizar tipo de exame customizado
 * @access Private (common, admin, master)
 */
router.put('/:id',
  authorize('common', 'admin', 'master'),
  examTypeController.updateExamType
);

/**
 * @route DELETE /api/exam-types/:id
 * @desc Desativar tipo de exame customizado
 * @access Private (common, admin, master)
 */
router.delete('/:id',
  authorize('common', 'admin', 'master'),
  examTypeController.deleteExamType
);

module.exports = router;
