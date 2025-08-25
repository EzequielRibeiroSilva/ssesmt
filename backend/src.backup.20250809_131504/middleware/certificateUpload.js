const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Criar diretório de uploads para certificados se não existir
const uploadDir = path.join(__dirname, '../../uploads/certificates');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configuração do storage para certificados
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Gerar nome único: employeeId_trainingId_timestamp.extensão
    const { employeeId, trainingId } = req.body;
    const timestamp = Date.now();
    const extension = path.extname(file.originalname);
    const filename = `${employeeId}_${trainingId}_${timestamp}${extension}`;
    cb(null, filename);
  }
});

// Filtro de arquivos - documentos e imagens
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/jpg', 
    'image/png',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Tipo de arquivo não permitido. Use: PDF, JPEG, PNG, WebP, DOC ou DOCX'), false);
  }
};

// Configuração do multer para certificados
const certificateUpload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB máximo
    files: 1 // Apenas 1 arquivo por vez
  }
});

// Middleware para upload de certificado
exports.uploadCertificate = certificateUpload.single('certificate');

// Middleware para tratamento de erros do multer
exports.handleCertificateUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'Arquivo muito grande. Tamanho máximo: 10MB'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Apenas um arquivo é permitido'
      });
    }
    return res.status(400).json({
      success: false,
      message: 'Erro no upload do arquivo'
    });
  }
  
  if (err) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  
  next();
};

// Middleware para validação de arquivo obrigatório
exports.requireCertificate = (req, res, next) => {
  const { trainingId } = req.body;
  
  // Buscar configuração do treinamento para verificar se certificado é obrigatório
  // Por enquanto, vamos assumir que é opcional
  // TODO: Implementar verificação baseada na configuração do treinamento
  
  next();
};

// Função utilitária para remover arquivo
exports.removeFile = (filename) => {
  if (!filename) return;
  
  const filePath = path.join(uploadDir, filename);
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`Arquivo removido: ${filename}`);
    }
  } catch (error) {
    console.error(`Erro ao remover arquivo ${filename}:`, error);
  }
};

// Função para validar se arquivo existe
exports.fileExists = (filename) => {
  if (!filename) return false;
  
  const filePath = path.join(uploadDir, filename);
  return fs.existsSync(filePath);
};

// Função para obter informações do arquivo
exports.getFileInfo = (filename) => {
  if (!filename) return null;
  
  const filePath = path.join(uploadDir, filename);
  try {
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      return {
        filename,
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
        path: filePath
      };
    }
  } catch (error) {
    console.error(`Erro ao obter informações do arquivo ${filename}:`, error);
  }
  
  return null;
};
