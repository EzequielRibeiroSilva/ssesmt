const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const asoController = require('../controllers/aso.controller');
const { authenticateToken } = require('../middleware/auth');

// Configuração do multer para upload de documentos ASO
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '../../uploads/asos');
    
    // Criar diretório se não existir
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // Gerar nome único para o arquivo
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    cb(null, `aso-${uniqueSuffix}${extension}`);
  }
});

const fileFilter = (req, file, cb) => {
  // Aceitar apenas PDFs
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Apenas arquivos PDF são permitidos'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  }
});

// Middleware de autenticação para todas as rotas
router.use(authenticateToken);

// === ROTAS ASO ===

/**
 * @route POST /api/asos
 * @desc Criar novo ASO
 * @access Private
 */
router.post('/', upload.single('documento'), asoController.createASO);

/**
 * @route GET /api/asos/employee/:employeeId
 * @desc Buscar ASOs de um colaborador
 * @access Private
 */
router.get('/employee/:employeeId', asoController.getASOsByEmployee);

/**
 * @route GET /api/asos/:id
 * @desc Buscar ASO por ID
 * @access Private
 */
router.get('/:id', asoController.getASOById);

/**
 * @route GET /api/asos/employee/:employeeId/pcmso-exams
 * @desc Buscar exames previstos do PCMSO para um colaborador
 * @access Private
 */
router.get('/employee/:employeeId/pcmso-exams', asoController.getExamsFromPCMSO);

/**
 * @route GET /api/asos/:id/download
 * @desc Download do documento ASO
 * @access Private
 */
router.get('/:id/download', asoController.downloadASO);

/**
 * @route GET /api/asos/generate-identifier
 * @desc Gerar próximo identificador
 * @access Private
 */
router.get('/generate-identifier', asoController.getNextIdentifier);

module.exports = router;
