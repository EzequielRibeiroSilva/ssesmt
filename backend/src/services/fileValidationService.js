/**
 * Serviço de validação de arquivos para importação em massa
 */

const ALLOWED_MIME_TYPES = [
  'text/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_RECORDS = 1000;

/**
 * Valida arquivo enviado
 */
const validateFile = async (file, user) => {
  const errors = [];
  
  try {
    // Validar tipo MIME
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      errors.push('Tipo de arquivo não permitido. Use apenas CSV ou XLSX.');
    }

    // Validar tamanho
    if (file.size > MAX_FILE_SIZE) {
      errors.push(`Arquivo muito grande. Tamanho máximo: ${MAX_FILE_SIZE / 1024 / 1024}MB`);
    }

    // Validar se arquivo não está vazio
    if (file.size === 0) {
      errors.push('Arquivo está vazio');
    }

    // Validar nome do arquivo
    if (!file.originalname || file.originalname.trim() === '') {
      errors.push('Nome do arquivo é inválido');
    }

    // Validar extensão
    const allowedExtensions = ['.csv', '.xlsx', '.xls'];
    const fileExtension = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
    
    if (!allowedExtensions.includes(fileExtension)) {
      errors.push('Extensão de arquivo não permitida. Use .csv, .xlsx ou .xls');
    }

    // Validar se usuário tem permissão
    if (!user || !user.id) {
      errors.push('Usuário não autenticado');
    }

    // CORREÇÃO: Não exigir unitId do usuário, pois a unidade será especificada no upload
    // A validação de unidade será feita no controller com o targetUnitId

    // Validar encoding para CSV
    if (file.mimetype === 'text/csv') {
      const encoding = detectEncoding(file.buffer);
      if (encoding !== 'utf-8' && encoding !== 'ascii') {
        errors.push('Arquivo CSV deve usar codificação UTF-8');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      fileInfo: {
        name: file.originalname,
        size: file.size,
        type: file.mimetype,
        encoding: file.mimetype === 'text/csv' ? detectEncoding(file.buffer) : 'binary'
      }
    };
  } catch (error) {
    console.error('Erro na validação do arquivo:', error);
    return {
      isValid: false,
      errors: ['Erro interno na validação do arquivo'],
      fileInfo: null
    };
  }
};

/**
 * Detecta encoding do arquivo (simplificado)
 */
const detectEncoding = (buffer) => {
  try {
    // Verificar BOM UTF-8
    if (buffer.length >= 3 && 
        buffer[0] === 0xEF && 
        buffer[1] === 0xBB && 
        buffer[2] === 0xBF) {
      return 'utf-8';
    }

    // Tentar decodificar como UTF-8
    const text = buffer.toString('utf-8');
    
    // Verificar se há caracteres de substituição (indicativo de encoding incorreto)
    if (text.includes('\uFFFD')) {
      return 'unknown';
    }

    // Verificar se contém apenas ASCII
    if (/^[\x00-\x7F]*$/.test(text)) {
      return 'ascii';
    }

    return 'utf-8';
  } catch (error) {
    return 'unknown';
  }
};

/**
 * Valida estrutura básica do arquivo
 */
const validateFileStructure = async (data) => {
  const errors = [];
  
  try {
    if (!Array.isArray(data)) {
      errors.push('Dados do arquivo devem ser um array');
      return { isValid: false, errors };
    }

    if (data.length === 0) {
      errors.push('Arquivo não contém dados');
      return { isValid: false, errors };
    }

    if (data.length > MAX_RECORDS) {
      errors.push(`Máximo de ${MAX_RECORDS} registros permitido. Arquivo contém ${data.length} registros.`);
    }

    // Validar cabeçalho
    const requiredColumns = ['nome', 'matricula', 'setor', 'funcao', 'admissao'];
    const optionalColumns = ['cpf', 'email', 'telefone', 'endereco', 'status', 'isPcd'];
    const allValidColumns = [...requiredColumns, ...optionalColumns];

    const firstRow = data[0];
    if (!firstRow || typeof firstRow !== 'object') {
      errors.push('Primeira linha deve conter o cabeçalho');
      return { isValid: false, errors };
    }

    const fileColumns = Object.keys(firstRow);
    
    // Verificar colunas obrigatórias
    const missingRequired = requiredColumns.filter(col => !fileColumns.includes(col));
    if (missingRequired.length > 0) {
      errors.push(`Colunas obrigatórias ausentes: ${missingRequired.join(', ')}`);
    }

    // Verificar colunas inválidas
    const invalidColumns = fileColumns.filter(col => !allValidColumns.includes(col));
    if (invalidColumns.length > 0) {
      errors.push(`Colunas não reconhecidas: ${invalidColumns.join(', ')}`);
    }

    // Verificar se há pelo menos uma linha de dados
    if (data.length < 1) {
      errors.push('Arquivo deve conter pelo menos um registro de dados');
    }

    return {
      isValid: errors.length === 0,
      errors,
      structure: {
        totalRecords: data.length,
        columns: fileColumns,
        requiredColumns: requiredColumns.filter(col => fileColumns.includes(col)),
        optionalColumns: optionalColumns.filter(col => fileColumns.includes(col)),
        missingRequired,
        invalidColumns
      }
    };
  } catch (error) {
    console.error('Erro na validação da estrutura:', error);
    return {
      isValid: false,
      errors: ['Erro interno na validação da estrutura do arquivo']
    };
  }
};

/**
 * Valida tipos de dados básicos
 */
const validateDataTypes = (data) => {
  const errors = [];
  const warnings = [];
  
  try {
    data.forEach((row, index) => {
      const lineNumber = index + 2; // +2 porque linha 1 é cabeçalho e array é 0-indexed
      
      // Validar se todos os campos obrigatórios estão presentes
      if (!row.nome || typeof row.nome !== 'string' || row.nome.trim() === '') {
        errors.push(`Linha ${lineNumber}: Nome é obrigatório`);
      }
      
      if (!row.matricula || typeof row.matricula !== 'string' || row.matricula.trim() === '') {
        errors.push(`Linha ${lineNumber}: Matrícula é obrigatória`);
      }
      
      if (!row.setor || typeof row.setor !== 'string' || row.setor.trim() === '') {
        errors.push(`Linha ${lineNumber}: Setor é obrigatório`);
      }
      
      if (!row.funcao || typeof row.funcao !== 'string' || row.funcao.trim() === '') {
        errors.push(`Linha ${lineNumber}: Função é obrigatória`);
      }
      
      if (!row.admissao) {
        errors.push(`Linha ${lineNumber}: Data de admissão é obrigatória`);
      }

      // Validar tipos de campos opcionais
      if (row.email && typeof row.email !== 'string') {
        warnings.push(`Linha ${lineNumber}: Email deve ser texto`);
      }
      
      if (row.telefone && typeof row.telefone !== 'string') {
        warnings.push(`Linha ${lineNumber}: Telefone deve ser texto`);
      }
      
      if (row.endereco && typeof row.endereco !== 'string') {
        warnings.push(`Linha ${lineNumber}: Endereço deve ser texto`);
      }

      // Validar campos booleanos
      if (row.isPcd !== undefined && 
          typeof row.isPcd !== 'boolean' && 
          typeof row.isPcd !== 'string' && 
          typeof row.isPcd !== 'number') {
        warnings.push(`Linha ${lineNumber}: isPcd deve ser true/false, sim/não ou 1/0`);
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      stats: {
        totalRows: data.length,
        errorRows: errors.length,
        warningRows: warnings.length
      }
    };
  } catch (error) {
    console.error('Erro na validação de tipos:', error);
    return {
      isValid: false,
      errors: ['Erro interno na validação de tipos de dados']
    };
  }
};

/**
 * Sanitiza dados do arquivo
 */
const sanitizeData = (data) => {
  try {
    return data.map(row => {
      const sanitized = {};
      
      // Sanitizar campos de texto
      ['nome', 'matricula', 'setor', 'funcao', 'cpf', 'email', 'telefone', 'endereco', 'status'].forEach(field => {
        if (row[field] !== undefined && row[field] !== null) {
          sanitized[field] = String(row[field]).trim();
        }
      });

      // Sanitizar data
      if (row.admissao !== undefined && row.admissao !== null) {
        sanitized.admissao = String(row.admissao).trim();
      }

      // Sanitizar campo booleano
      if (row.isPcd !== undefined && row.isPcd !== null) {
        const value = String(row.isPcd).toLowerCase().trim();
        sanitized.isPcd = ['true', 'sim', '1', 'yes'].includes(value);
      }

      return sanitized;
    });
  } catch (error) {
    console.error('Erro na sanitização:', error);
    throw new Error('Erro na sanitização dos dados');
  }
};

/**
 * Valida apenas o tipo do arquivo
 */
const validateFileType = (file) => {
  try {
    if (!file || !file.mimetype) {
      return {
        isValid: false,
        error: 'Arquivo não fornecido ou tipo MIME ausente'
      };
    }

    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return {
        isValid: false,
        error: `Tipo de arquivo não suportado: ${file.mimetype}`
      };
    }

    return { isValid: true };
  } catch (error) {
    return {
      isValid: false,
      error: `Erro na validação do tipo: ${error.message}`
    };
  }
};

/**
 * Valida apenas o tamanho do arquivo
 */
const validateFileSize = (file) => {
  try {
    if (!file || typeof file.size !== 'number') {
      return {
        isValid: false,
        error: 'Arquivo não fornecido ou tamanho ausente'
      };
    }

    if (file.size > MAX_FILE_SIZE) {
      return {
        isValid: false,
        error: `Arquivo muito grande. Tamanho máximo: ${(MAX_FILE_SIZE / (1024 * 1024)).toFixed(1)}MB`
      };
    }

    if (file.size === 0) {
      return {
        isValid: false,
        error: 'Arquivo vazio'
      };
    }

    return { isValid: true };
  } catch (error) {
    return {
      isValid: false,
      error: `Erro na validação do tamanho: ${error.message}`
    };
  }
};

module.exports = {
  validateFile,
  validateFileStructure,
  validateDataTypes,
  sanitizeData,
  validateFileType,
  validateFileSize,
  MAX_FILE_SIZE,
  MAX_RECORDS,
  ALLOWED_MIME_TYPES
};
