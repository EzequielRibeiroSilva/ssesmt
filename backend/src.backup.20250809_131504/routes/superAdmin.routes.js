const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { requireSuperAdmin } = require('../middleware/superAdmin.middleware');
const {
  getAllMasterUsers,
  createMasterUser,
  updateMasterUser,
  deactivateMasterUser
} = require('../controllers/superAdmin.controller');

/**
 * @route GET /api/super-admin/users
 * @desc Listar todos os usuários MASTER
 * @access Super Admin only
 */
router.get('/users', authenticate, requireSuperAdmin, getAllMasterUsers);

/**
 * @route POST /api/super-admin/users
 * @desc Criar novo usuário MASTER
 * @access Super Admin only
 */
router.post('/users', authenticate, requireSuperAdmin, createMasterUser);

/**
 * @route PUT /api/super-admin/users/:id
 * @desc Atualizar usuário MASTER
 * @access Super Admin only
 */
router.put('/users/:id', authenticate, requireSuperAdmin, updateMasterUser);

/**
 * @route DELETE /api/super-admin/users/:id
 * @desc Desativar usuário MASTER
 * @access Super Admin only
 */
router.delete('/users/:id', authenticate, requireSuperAdmin, deactivateMasterUser);

module.exports = router;
