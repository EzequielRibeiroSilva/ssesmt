const multer = require('multer');
const path = require('path');
const fs = require('fs');

/**
 * Configuração de armazenamento seguro para uploads
 */
const createSecureStorage = (uploadPath, allowedTypes, maxSize = 5 * 1024 * 1024) => {
  // Garantir que o diretório existe
  if (!fs.existsSync(uploadPath)) {
    fs.mkdirSync(uploadPath, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      // Gerar nome único e seguro
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const sanitizedOriginalName = file.originalname
        .replace(/[^a-zA-Z0-9.-]/g, '_') // Remover caracteres especiais
        .toLowerCase();
      
      const extension = path.extname(sanitizedOriginalName);
      const baseName = path.basename(sanitizedOriginalName, extension);
      
      cb(null, `${baseName}_${uniqueSuffix}${extension}`);
    }
  });

  const fileFilter = (req, file, cb) => {
    // Verificar tipo MIME
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error(`Tipo de arquivo não permitido. Tipos aceitos: ${allowedTypes.join(', ')}`), false);
    }

    // Verificar extensão do arquivo
    const extension = path.extname(file.originalname).toLowerCase();
    const allowedExtensions = {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp'],
      'application/pdf': ['.pdf'],
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    };

    const validExtensions = allowedExtensions[file.mimetype] || [];
    if (!validExtensions.includes(extension)) {
      return cb(new Error(`Extensão de arquivo inválida: ${extension}`), false);
    }

    cb(null, true);
  };

  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: maxSize,
      files: 1, // Máximo 1 arquivo por upload
      fields: 10, // Máximo 10 campos no formulário
      fieldNameSize: 100, // Máximo 100 caracteres no nome do campo
      fieldSize: 1024 * 1024 // Máximo 1MB por campo de texto
    }
  });
};

/**
 * Middleware para validação de imagens (avatares, assinaturas)
 */
const imageUpload = createSecureStorage(
  'uploads/images',
  ['image/jpeg', 'image/png', 'image/webp'],
  2 * 1024 * 1024 // 2MB
);

/**
 * Middleware para validação de avatares
 */
const avatarUpload = createSecureStorage(
  'uploads/avatars',
  ['image/jpeg', 'image/png', 'image/webp'],
  1 * 1024 * 1024 // 1MB
);

/**
 * Middleware para validação de assinaturas
 */
const signatureUpload = createSecureStorage(
  'uploads/signatures',
  ['image/png', 'image/jpeg'],
  500 * 1024 // 500KB
);

/**
 * Middleware para validação de documentos
 */
const documentUpload = createSecureStorage(
  'uploads/documents',
  ['application/pdf', 'text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  10 * 1024 * 1024 // 10MB
);

/**
 * Middleware para validação de backup
 */
const backupUpload = createSecureStorage(
  'uploads/backups',
  ['application/json', 'application/zip', 'application/x-zip-compressed'],
  100 * 1024 * 1024 // 100MB
);

/**
 * Middleware para validar e sanitizar dados de upload
 */
const validateUploadData = (req, res, next) => {
  // Verificar se há arquivo
  if (!req.file && !req.files) {
    return res.status(400).json({
      success: false,
      message: 'Nenhum arquivo foi enviado'
    });
  }

  const file = req.file || (req.files && req.files[0]);
  
  if (!file) {
    return res.status(400).json({
      success: false,
      message: 'Arquivo inválido'
    });
  }

  // Verificar se o arquivo foi salvo corretamente
  if (!fs.existsSync(file.path)) {
    return res.status(500).json({
      success: false,
      message: 'Erro ao salvar arquivo'
    });
  }

  // Adicionar informações do arquivo à requisição
  req.uploadedFile = {
    originalName: file.originalname,
    filename: file.filename,
    path: file.path,
    size: file.size,
    mimetype: file.mimetype
  };

  next();
};

/**
 * Middleware para limpeza de arquivos temporários em caso de erro
 */
const cleanupOnError = (err, req, res, next) => {
  if (req.file && fs.existsSync(req.file.path)) {
    fs.unlinkSync(req.file.path);
  }
  
  if (req.files) {
    req.files.forEach(file => {
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    });
  }
  
  next(err);
};

/**
 * Middleware para verificar espaço em disco
 */
const checkDiskSpace = (req, res, next) => {
  try {
    const stats = fs.statSync('uploads');
    const freeSpace = stats.size; // Simplificado - em produção usar biblioteca específica
    
    if (req.file && req.file.size > freeSpace) {
      return res.status(507).json({
        success: false,
        message: 'Espaço insuficiente no servidor'
      });
    }
    
    next();
  } catch (error) {
    next();
  }
};

/**
 * Middleware para verificar vírus (placeholder - implementar com antivírus real)
 */
const virusCheck = (req, res, next) => {
  // Em produção, integrar com serviço de antivírus
  // Por enquanto, apenas verificar extensões suspeitas
  
  if (req.file) {
    const suspiciousExtensions = ['.exe', '.bat', '.cmd', '.scr', '.pif', '.com', '.vbs', '.js'];
    const extension = path.extname(req.file.originalname).toLowerCase();
    
    if (suspiciousExtensions.includes(extension)) {
      // Remover arquivo suspeito
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      return res.status(400).json({
        success: false,
        message: 'Tipo de arquivo não permitido por motivos de segurança'
      });
    }
  }
  
  next();
};

/**
 * Middleware combinado para upload seguro
 */
const secureUpload = (uploadType = 'image') => {
  const uploaders = {
    image: imageUpload,
    avatar: avatarUpload,
    signature: signatureUpload,
    document: documentUpload,
    backup: backupUpload
  };

  const uploader = uploaders[uploadType] || imageUpload;

  return [
    checkDiskSpace,
    uploader.single('file'),
    virusCheck,
    validateUploadData,
    cleanupOnError
  ];
};

module.exports = {
  imageUpload,
  avatarUpload,
  signatureUpload,
  documentUpload,
  backupUpload,
  validateUploadData,
  cleanupOnError,
  checkDiskSpace,
  virusCheck,
  secureUpload
};
