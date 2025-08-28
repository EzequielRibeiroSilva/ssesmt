const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const pgrController = require('../controllers/pgr.controller');
const riskController = require('../controllers/risk.controller');
const { authenticate } = require('../middleware/auth');
const { validateUserCompany, validateCompanyAccess } = require('../middleware/companyValidation');

// Configuração do multer para upload de documentos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads/pgr');
    
    // Criar diretório se não existir
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Gerar nome único para o arquivo
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    cb(null, `pgr-${uniqueSuffix}${extension}`);
  }
});

const fileFilter = (req, file, cb) => {
  // Aceitar apenas PDF e DOCX
  const allowedTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword'
  ];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Tipo de arquivo não permitido. Apenas PDF e DOCX são aceitos.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  }
});

// Middleware de autenticação para todas as rotas
router.use(authenticate);

// === ROTAS DE PGR ===

// Listar PGRs da empresa
router.get('/', validateCompanyAccess, pgrController.index);

// 🆕 Listar PGRs por unidade
router.get('/unit/:unitId', validateUserCompany, pgrController.getPGRsByUnit);

// Buscar PGR por ID
router.get('/:id', validateUserCompany, pgrController.show);

// Criar novo PGR
router.post('/', upload.single('documento'), validateUserCompany, pgrController.store);

// Atualizar PGR (edição limitada)
router.put('/:id', upload.single('documento'), validateUserCompany, pgrController.update);

// Excluir PGR
router.delete('/:id', validateUserCompany, pgrController.destroy);

// Download do documento
router.get('/:id/download', validateUserCompany, pgrController.download);

// 🔥 CORREÇÃO CRÍTICA: Gerar identificador único para novo PGR (DEVE VIR ANTES DAS ROTAS COM :id)
router.get('/generate-identifier', authenticate, validateUserCompany, pgrController.generateIdentifier);

// Visualizar documento (preview)
router.get('/:id/document', validateUserCompany, pgrController.viewDocument);

// === ROTAS DE RISCOS ===

// Listar todos os riscos
router.get('/risks/all', riskController.index);

// Listar riscos agrupados por tipo
router.get('/risks/grouped', riskController.groupedByType);

// Listar tipos de risco disponíveis
router.get('/risks/types', riskController.types);

// Buscar risco por ID
router.get('/risks/:id', riskController.show);

// Criar novo risco
router.post('/risks', riskController.store);

// Atualizar risco
router.put('/risks/:id', riskController.update);

// Desativar risco
router.delete('/risks/:id', riskController.destroy);

module.exports = router;
