const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authenticateToken } = require('../middleware/auth');
const { validateUserCompany } = require('../middleware/companyValidation');
const pcmsoController = require('../controllers/pcmso.controller');

// Configuração do multer para upload de documentos PCMSO
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '../../uploads/pcmso');
    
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
    cb(null, `pcmso-${uniqueSuffix}${extension}`);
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

// === ROTAS PCMSO ===

/**
 * @route   POST /api/pcmso
 * @desc    Criar novo PCMSO vinculado a um PGR
 * @access  Private
 */
router.post('/', upload.single('documento'), pcmsoController.createPCMSO);

/**
 * @route   GET /api/pcmso/pgr/:pgrId
 * @desc    Buscar PCMSO por ID do PGR
 * @access  Private
 */
router.get('/pgr/:pgrId', pcmsoController.getPCMSOByPGR);

/**
 * @route   GET /api/pcmso/:id
 * @desc    Buscar PCMSO por ID
 * @access  Private
 */
router.get('/:id', pcmsoController.getPCMSOById);

/**
 * @route   GET /api/pcmso/company/:companyId
 * @desc    Listar PCMSOs por empresa
 * @access  Private
 */
router.get('/company/:companyId', pcmsoController.getPCMSOsByCompany);

/**
 * @route   GET /api/pcmso/unit/:unitId
 * @desc    Listar PCMSOs por unidade
 * @access  Private
 */
router.get('/unit/:unitId', pcmsoController.getPCMSOsByUnit);

/**
 * @route   PUT /api/pcmso/:id
 * @desc    Atualizar PCMSO
 * @access  Private
 */
router.put('/:id', upload.single('documento'), pcmsoController.updatePCMSO);

/**
 * @route   DELETE /api/pcmso/:id
 * @desc    Excluir PCMSO
 * @access  Private
 */
router.delete('/:id', pcmsoController.deletePCMSO);

/**
 * @route   GET /api/pcmso/:id/download
 * @desc    Download do documento PCMSO
 * @access  Private
 */
router.get('/:id/download', pcmsoController.downloadPCMSO);

/**
 * @route   GET /api/pcmso/:id/document
 * @desc    Visualizar documento PCMSO (preview)
 * @access  Private
 */
router.get('/:id/document', validateUserCompany, pcmsoController.viewDocument);

/**
 * @route   POST /api/pcmso/generate-identifier
 * @desc    Gerar próximo identificador único para PCMSO
 * @access  Private
 */
router.post('/generate-identifier', pcmsoController.generateIdentifier);

/**
 * @route   GET /api/pcmso/alerts/pending
 * @desc    Buscar PCMSOs com alertas pendentes (vencendo/vencidos)
 * @access  Private
 */
router.get('/alerts/pending', pcmsoController.getPendingAlerts);

/**
 * @route   POST /api/pcmso/:pcmsoId/sector-exams
 * @desc    Adicionar exames a um setor no PCMSO
 * @access  Private
 */
router.post('/:pcmsoId/sector-exams', pcmsoController.addSectorExams);

/**
 * @route   POST /api/pcmso/:pcmsoId/function-exams
 * @desc    Adicionar exames a uma função no PCMSO
 * @access  Private
 */
router.post('/:pcmsoId/function-exams', pcmsoController.addFunctionExams);

/**
 * @route   GET /api/pcmso/:id/debug-exams
 * @desc    DEBUG: Verificar exames no banco de dados
 * @access  Private
 */
router.get('/:id/debug-exams', pcmsoController.debugPCMSOExams);

module.exports = router;
