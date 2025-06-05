const express = require('express');
const { body } = require('express-validator');
const profileController = require('../controllers/profile.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { uploadAvatar, handleUploadError } = require('../middleware/upload');

const router = express.Router();

// Aplicar middleware de autenticação em todas as rotas
router.use(authenticate);

// GET /api/profile - Obter dados do perfil
router.get('/', profileController.getProfile);

// PUT /api/profile - Atualizar dados do perfil (exceto senha)
router.put(
  '/',
  [
    body('name')
      .optional({ nullable: true, checkFalsy: true })
      .isLength({ min: 2 })
      .withMessage('Nome deve ter pelo menos 2 caracteres'),
    body('phone')
      .optional({ nullable: true, checkFalsy: true })
      .isLength({ min: 8 })
      .withMessage('Telefone deve ter pelo menos 8 dígitos'),
    body('address')
      .optional({ nullable: true, checkFalsy: true })
      .isLength({ max: 500 })
      .withMessage('Endereço deve ter no máximo 500 caracteres')
  ],
  validate,
  profileController.updateProfile
);

// PUT /api/profile/password - Atualizar senha
router.put(
  '/password',
  [
    body('currentPassword')
      .notEmpty()
      .withMessage('Senha atual é obrigatória'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('Nova senha deve ter pelo menos 6 caracteres'),
    body('confirmPassword')
      .notEmpty()
      .withMessage('Confirmação de senha é obrigatória')
  ],
  validate,
  profileController.updatePassword
);

// PUT /api/profile/avatar - Atualizar avatar via upload
router.put(
  '/avatar',
  uploadAvatar,
  handleUploadError,
  profileController.updateAvatar
);

module.exports = router;
