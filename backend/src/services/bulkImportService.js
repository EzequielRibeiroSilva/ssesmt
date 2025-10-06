const csvParser = require('../utils/csvParser');
const xlsxParser = require('../utils/xlsxParser');
const { Employee, Unit, Company, Function, Sector, sequelize } = require('../models');
const { Op } = require('sequelize');
const encryptionService = require('./encryptionService');
const confirmationService = require('./confirmationService');
const { v4: uuidv4 } = require('uuid');

// Cache temporário para dados de importação (em produção, usar Redis)
const importCache = new Map();

// Configurações
const BATCH_SIZE = 50; // Registros processados por lote
const CACHE_TTL = 30 * 60 * 1000; // 30 minutos em millisegundos

// Função para normalizar WhatsApp (mesma lógica do employee.controller.js)
const normalizeWhatsAppForBulk = (phone) => {
  if (!phone || phone.trim() === '') {
    throw new Error('WhatsApp é obrigatório');
  }

  // Remove todos os caracteres não numéricos
  const cleanPhone = phone.replace(/\D/g, '');

  // Lista de DDDs válidos do Brasil
  const validDDDs = [
    '11', '12', '13', '14', '15', '16', '17', '18', '19', // SP
    '21', '22', '24', // RJ
    '27', '28', // ES
    '31', '32', '33', '34', '35', '37', '38', // MG
    '41', '42', '43', '44', '45', '46', // PR
    '47', '48', '49', // SC
    '51', '53', '54', '55', // RS
    '61', // DF
    '62', '64', // GO
    '63', // TO
    '65', '66', // MT
    '67', // MS
    '68', // AC
    '69', // RO
    '71', '73', '74', '75', '77', // BA
    '79', // SE
    '81', '87', // PE
    '82', // AL
    '83', // PB
    '84', // RN
    '85', '88', // CE
    '86', '89', // PI
    '91', '93', '94', // PA
    '92', '97', // AM
    '95', // RR
    '96', // AP
    '98', '99' // MA
  ];

  // Se já tem código do país (13 dígitos: 55 + DDD + 9 dígitos)
  if (cleanPhone.length === 13 && cleanPhone.startsWith('55')) {
    const ddd = cleanPhone.substring(2, 4);
    if (validDDDs.includes(ddd)) {
      return `+${cleanPhone}`;
    }
  }

  // Se tem DDD + número (11 dígitos: DDD + 9 dígitos)
  if (cleanPhone.length === 11) {
    const ddd = cleanPhone.substring(0, 2);
    if (validDDDs.includes(ddd)) {
      return `+55${cleanPhone}`;
    }
  }

  // Se tem DDD + número antigo (10 dígitos: DDD + 8 dígitos)
  if (cleanPhone.length === 10) {
    const ddd = cleanPhone.substring(0, 2);
    if (validDDDs.includes(ddd)) {
      return `+55${cleanPhone}`;
    }
  }

  // Se tem apenas o número (9 dígitos) - assumir DDD 11 (SP)
  if (cleanPhone.length === 9) {
    return `+5511${cleanPhone}`;
  }

  // Se tem 8 dígitos (número antigo sem DDD) - assumir DDD 11 (SP)
  if (cleanPhone.length === 8) {
    return `+5511${cleanPhone}`;
  }

  // Se não se encaixa nos padrões, retorna como está
  return phone.startsWith('+') ? phone : `+${cleanPhone}`;
};

/**
 * Processa arquivo enviado e valida dados
 */
const processFile = async (file, user, uploadId, targetUnitId = null) => {
  try {
    let data;

    // Parse do arquivo baseado no tipo
    if (file.mimetype === 'text/csv') {
      data = await csvParser.parse(file.buffer);
    } else {
      try {
        data = await xlsxParser.parse(file.buffer);
      } catch (xlsxError) {
        console.error('❌ ERRO CRÍTICO no parsing XLSX:', xlsxError);
        throw new Error(`Erro no parsing do arquivo XLSX: ${xlsxError.message}`);
      }
    }

    // Validar estrutura básica
    if (!data || data.length === 0) {
      throw new Error('Arquivo vazio ou inválido');
    }

    // Verificar colunas obrigatórias (COM telefone obrigatório)
    const requiredColumns = ['nome', 'matricula', 'telefone', 'setor', 'funcao', 'admissao'];
    const firstRow = data[0];
    const missingColumns = requiredColumns.filter(col => !(col in firstRow));

    if (missingColumns.length > 0) {
      throw new Error(`Colunas obrigatórias ausentes: ${missingColumns.join(', ')}`);
    }

    // Limitar número de registros
    if (data.length > 1000) {
      throw new Error('Máximo de 1000 registros permitido por importação');
    }

    // Usar unidade de destino ou unidade do usuário
    const unitId = targetUnitId || user.unitId;

    if (!unitId) {
      throw new Error('Unidade de destino é obrigatória');
    }

    // VALIDAÇÃO CRÍTICA: Verificar se a unidade pertence à empresa do usuário
    const { Unit } = require('../models');
    const targetUnit = await Unit.findOne({
      where: {
        id: unitId,
        CompanyId: user.companyId
      }
    });

    if (!targetUnit) {
      throw new Error('Unidade não pertence à empresa do usuário ou não existe');
    }

    // Validar dados linha por linha
    const validationResult = await validateEmployeeData(data, user, unitId);

    // Armazenar no cache temporário
    importCache.set(uploadId, {
      userId: user.id,
      unitId: unitId, // Usar unidade de destino
      companyId: user.companyId,
      originalData: data,
      validationResult,
      timestamp: new Date(),
      status: 'validated'
    });

    // Limpar cache antigo (mais de 1 hora)
    cleanOldCache();

    return {
      summary: {
        totalRecords: data.length,
        validRecords: validationResult.validRecords.length,
        invalidRecords: validationResult.invalidRecords.length,
        duplicateRecords: validationResult.duplicateRecords.length
      },
      validationReport: [
        ...validationResult.validRecords.map(record => ({
          line: record.line,
          status: 'valid',
          data: record.data
        })),
        ...validationResult.invalidRecords.map(record => ({
          line: record.line,
          status: 'error',
          errors: record.errors,
          data: record.data
        })),
        ...validationResult.duplicateRecords.map(record => ({
          line: record.line,
          status: 'duplicate',
          errors: ['Registro duplicado no arquivo'],
          data: record.data
        }))
      ]
    };
  } catch (error) {
    console.error('Erro no processamento do arquivo:', error);
    throw error;
  }
};

/**
 * Valida dados dos colaboradores
 */
const validateEmployeeData = async (data, user, targetUnitId) => {
  const validRecords = [];
  const invalidRecords = [];
  const duplicateRecords = [];
  const seenMatriculas = new Set();
  const seenNomes = new Set();

  // Debug: Verificar dados do usuário
  // Log removido por segurança
  // Validação crítica: verificar se companyId existe
  if (!user?.companyId) {
    throw new Error('CompanyId do usuário não encontrado. Usuário deve estar associado a uma empresa.');
  }

  // Buscar setores e funções da empresa para validação
  const [sectors, functions] = await Promise.all([
    Sector.findAll({ where: { companyId: user.companyId } }),
    Function.findAll({ where: { companyId: user.companyId } })
  ]);

  const sectorNames = new Set(sectors.map(s => s.name.toLowerCase()));
  const functionNames = new Set(functions.map(f => f.name.toLowerCase()));

  for (let i = 0; i < data.length; i++) {
    const record = data[i];
    const line = i + 2; // +2 porque linha 1 é cabeçalho e array é 0-indexed
    const errors = [];

    // Validar campos obrigatórios
    if (!record.nome || record.nome.trim().length < 2) {
      errors.push('Nome deve ter pelo menos 2 caracteres');
    }
    if (!record.matricula || record.matricula.trim().length === 0) {
      errors.push('Matrícula é obrigatória');
    }
    if (!record.telefone || record.telefone.trim().length === 0) {
      errors.push('Telefone é obrigatório');
    }
    if (!record.setor || record.setor.trim().length === 0) {
      errors.push('Setor é obrigatório');
    }
    if (!record.funcao || record.funcao.trim().length === 0) {
      errors.push('Função é obrigatória');
    }
    if (!record.admissao) {
      errors.push('Data de admissão é obrigatória');
    }

    // Validar formato dos dados
    if (record.nome && !/^[a-zA-ZÀ-ÿ\s]+$/.test(record.nome.trim())) {
      errors.push('Nome deve conter apenas letras e espaços');
    }
    if (record.matricula && !/^[a-zA-Z0-9_-]+$/.test(record.matricula.trim())) {
      errors.push('Matrícula deve conter apenas letras, números, hífen e underscore');
    }

    // Validar CPF se fornecido
    if (record.cpf && record.cpf.trim()) {
      const cpfClean = normalizeCPF(record.cpf);
      if (!cpfClean) {
        errors.push('CPF deve conter exatamente 11 dígitos (formato aceito: 000.000.000-00 ou 00000000000)');
      } else if (!isValidCPF(cpfClean)) {
        errors.push('CPF inválido (algoritmo de validação falhou)');
      }
    }

    // Validar telefone se fornecido
    if (record.telefone && record.telefone.trim()) {
      const phoneRegex = /^\+?[1-9]\d{1,14}$/;
      const cleanPhone = record.telefone.replace(/\s/g, '');
      if (!phoneRegex.test(cleanPhone)) {
        errors.push('Telefone inválido (use formato +5511999999999)');
      }
    }

    // Validar data de admissão
    if (record.admissao) {
      const date = parseDate(record.admissao);
      if (!date) {
        errors.push('Data de admissão inválida (use formato YYYY-MM-DD ou DD/MM/YYYY)');
      } else if (typeof date === 'string') {
        // Validar formato ISO string (YYYY-MM-DD)
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
          errors.push('Data de admissão inválida (use formato YYYY-MM-DD ou DD/MM/YYYY)');
        }
      }
    }

    // Validar setor
    if (record.setor && !sectorNames.has(record.setor.trim().toLowerCase())) {
      errors.push(`Setor '${record.setor}' não encontrado na empresa`);
    }

    // Validar função
    if (record.funcao && !functionNames.has(record.funcao.trim().toLowerCase())) {
      errors.push(`Função '${record.funcao}' não encontrada na empresa`);
    }

    // Validar status se fornecido
    if (record.status && !['ativo', 'afastado', 'desligado'].includes(record.status.toLowerCase())) {
      errors.push('Status deve ser: ativo, afastado ou desligado');
    }

    // Verificar duplicações internas no arquivo
    const matriculaKey = `${record.matricula?.trim().toLowerCase()}`;
    const nomeKey = `${record.nome?.trim().toLowerCase()}`;

    if (seenMatriculas.has(matriculaKey)) {
      duplicateRecords.push({ line, data: record, errors: ['Matrícula duplicada no arquivo'] });
      continue;
    }
    if (seenNomes.has(nomeKey)) {
      duplicateRecords.push({ line, data: record, errors: ['Nome duplicado no arquivo'] });
      continue;
    }

    if (record.matricula) seenMatriculas.add(matriculaKey);
    if (record.nome) seenNomes.add(nomeKey);

    // Classificar registro
    if (errors.length === 0) {
      validRecords.push({ line, data: record });
    } else {
      invalidRecords.push({ line, data: record, errors });
    }
  }

  return { validRecords, invalidRecords, duplicateRecords };
};

/**
 * Executa a importação dos dados válidos
 */
const executeImport = async (uploadId, importId, user, sendEmails = true) => {
  // Log removido por segurança
  const transaction = await sequelize.transaction();

  try {
    const cacheData = importCache.get(uploadId);
    // Log removido por segurança
    if (!cacheData || cacheData.userId !== user.id) {
      console.error("Erro de segurança - detalhes removidos");
      throw new Error('Dados de importação não encontrados ou inválidos');
    }

    const { validationResult } = cacheData;
    const validRecords = validationResult.validRecords;

    // Log removido por segurança
    // Atualizar status
    updateImportStatus(importId, {
      status: 'processing',
      totalRecords: validRecords.length,
      processedRecords: 0,
      successRecords: 0,
      errorRecords: 0,
      errors: []
    });

    // Fila para envio de WhatsApp após commit
    const whatsappQueue = [];
    const batchSize = 50;
    let processedRecords = 0;
    let successRecords = 0;
    let errorRecords = 0;
    const errors = [];

    // Processar em lotes
    for (let i = 0; i < validRecords.length; i += batchSize) {
      const batch = validRecords.slice(i, i + batchSize);

      try {
        const batchResult = await processBatch(batch, user, cacheData.unitId, transaction, whatsappQueue);
        successRecords += batchResult.success;
        errorRecords += batchResult.errors.length;
        errors.push(...batchResult.errors);
        
        processedRecords += batch.length;
        
        // Atualizar progresso
        updateImportStatus(importId, {
          status: 'processing',
          totalRecords: validRecords.length,
          processedRecords,
          successRecords,
          errorRecords,
          errors
        });
        
        // Pequena pausa entre lotes
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error('Erro no lote:', error);
        errorRecords += batch.length;
        errors.push(`Erro no lote ${Math.floor(i/batchSize) + 1}: ${error.message}`);
      }
    }

    await transaction.commit();

    // Processar fila de WhatsApp após commit
    let whatsappSent = 0;
    let whatsappErrors = 0;

    for (const whatsappData of whatsappQueue) {
      try {
        // Log removido por segurança
        const fichaConfirmationResult = await confirmationService.createFichaConfirmation({
          employeeId: whatsappData.employeeId,
          whatsappNumber: whatsappData.whatsappNumber,
          companyId: whatsappData.companyId,
          unitId: whatsappData.unitId,
          expirationDays: 7
        });

        if (fichaConfirmationResult.success) {
          whatsappSent++;
        } else {
          whatsappErrors++;
        }
      } catch (whatsappError) {
        whatsappErrors++;
        console.error("Erro de segurança - detalhes removidos");
      }

      // Pequena pausa entre envios
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Log removido por segurança
    // Finalizar status
    updateImportStatus(importId, {
      status: 'completed',
      totalRecords: validRecords.length,
      processedRecords,
      successRecords,
      errorRecords,
      errors,
      completedAt: new Date(),
      whatsappSent,
      whatsappErrors
    });

    // Limpar cache
    importCache.delete(uploadId);

    return {
      recordsProcessed: processedRecords,
      recordsSuccess: successRecords,
      recordsError: errorRecords,
      processingTime: calculateProcessingTime(importId)
    };
  } catch (error) {
    await transaction.rollback();
    
    updateImportStatus(importId, {
      status: 'failed',
      error: error.message,
      failedAt: new Date()
    });
    
    throw error;
  }
};

/**
 * Processa um lote de registros
 */
const processBatch = async (batch, user, targetUnitId, transaction, whatsappQueue) => {
  // Log removido por segurança
  const results = { success: 0, errors: [] };

  for (const record of batch) {
    try {
      const employeeData = await prepareEmployeeData(record.data, user, targetUnitId);

      // Verificar duplicação no banco
      const existing = await Employee.findOne({
        where: {
          [Op.and]: [
            { matricula: employeeData.matricula },
            { UnitId: targetUnitId }
          ]
        },
        transaction,
        raw: true
      });

      if (existing) {
        // Verificação direta no banco para confirmar duplicação
        const directCheck = await Employee.sequelize.query(
          'SELECT id, name, matricula FROM "Employees" WHERE id = :id',
          {
            replacements: { id: existing.id },
            type: Employee.sequelize.QueryTypes.SELECT,
            transaction
          }
        );

        if (directCheck && directCheck.length > 0) {
          results.errors.push(`Linha ${record.line}: Colaborador já existe (matrícula ou nome duplicado)`);
          continue;
        }
      }

      // Criar colaborador
      const employee = await Employee.create(employeeData, { transaction });

      // Armazenar dados para envio de WhatsApp após commit
      if (employee.phone) {
        whatsappQueue.push({
          employeeId: employee.id,
          employeeName: employee.name,
          whatsappNumber: employee.phone.trim(),
          companyId: user.CompanyId,
          unitId: targetUnitId
        });
      }

      results.success++;
    } catch (error) {
      console.error('❌ [PROCESS BATCH] Erro ao processar registro:', {
        line: record.line,
        nome: record.data?.nome,
        error: error.message,
        stack: error.stack
      });
      results.errors.push(`Linha ${record.line}: ${error.message}`);
    }
  }
  
  return results;
};

/**
 * Prepara dados do colaborador para inserção
 */
const prepareEmployeeData = async (data, user, targetUnitId) => {
  // Buscar setor e função
  const [sector, func] = await Promise.all([
    Sector.findOne({
      where: {
        name: { [Op.iLike]: data.setor.trim() },
        companyId: user.companyId
      }
    }),
    Function.findOne({
      where: {
        name: { [Op.iLike]: data.funcao.trim() },
        companyId: user.companyId
      }
    })
  ]);

  const employeeData = {
    id: uuidv4(),
    name: data.nome.trim(),
    matricula: data.matricula.trim(),
    UnitId: targetUnitId, // CORREÇÃO: Usar UnitId (maiúsculo) conforme modelo
    CompanyId: user.companyId, // CORREÇÃO: Adicionar CompanyId para manter associação
    sectorId: sector?.id,
    functionId: func?.id,
    admissao: parseDate(data.admissao),
    status: data.status?.toLowerCase() || 'ativo',
    isPcd: parseBooleanField(data.pcd),
    // Campos obrigatórios para compatibilidade com modelo antigo
    setor: data.setor.trim(),
    funcao: data.funcao.trim(),
    createdAt: new Date(),
    updatedAt: new Date()
  };

  // Campos opcionais
  if (data.cpf && data.cpf.trim()) {
    employeeData.cpf = normalizeCPF(data.cpf);
  }
  if (data.telefone && data.telefone.trim()) {
    // Aplicar normalização de WhatsApp (mesma lógica do cadastro unitário)
    employeeData.phone = normalizeWhatsAppForBulk(data.telefone.trim());
  }
  // Campo endereco não é usado no sistema

  // Gerar hashes de busca
  employeeData.name_search_hash = encryptionService.generateSearchHash(employeeData.name);
  if (employeeData.cpf) {
    employeeData.cpf_search_hash = encryptionService.generateSearchHash(employeeData.cpf);
  }

  return employeeData;
};

/**
 * Cache de status de importação
 */
const importStatusCache = new Map();

const updateImportStatus = (importId, status) => {
  importStatusCache.set(importId, {
    ...importStatusCache.get(importId),
    ...status,
    lastUpdated: new Date()
  });
};

const getImportStatus = async (importId, user) => {
  return importStatusCache.get(importId);
};

const getValidationResult = async (uploadId, user) => {
  const cacheData = importCache.get(uploadId);
  if (!cacheData || cacheData.userId !== user.id) {
    return null;
  }
  return cacheData.validationResult;
};



/**
 * Funções utilitárias
 */
const isValidCPF = (cpf) => {
  // Verificar se é string e tem 11 dígitos
  if (typeof cpf !== 'string' || cpf.length !== 11) return false;

  // Verificar se todos os dígitos são iguais (CPF inválido)
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  // Verificar se contém apenas números
  if (!/^\d{11}$/.test(cpf)) return false;

  // Calcular primeiro dígito verificador
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cpf.charAt(i)) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(cpf.charAt(9))) return false;

  // Calcular segundo dígito verificador
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cpf.charAt(i)) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  return remainder === parseInt(cpf.charAt(10));
};

/**
 * Normaliza CPF removendo pontuação e validando formato
 * @param {string} cpf - CPF com ou sem pontuação
 * @returns {string} CPF normalizado (apenas números)
 */
const normalizeCPF = (cpf) => {
  if (!cpf || typeof cpf !== 'string') return '';

  // Remover todos os caracteres não numéricos
  const cleanCPF = cpf.replace(/[^\d]/g, '');

  // Retornar apenas se tiver 11 dígitos
  return cleanCPF.length === 11 ? cleanCPF : '';
};

const parseDate = (dateStr) => {
  if (!dateStr) {
    return null;
  }

  // Formato ISO (YYYY-MM-DD) - retornar string para DATEONLY
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    // Validar se é uma data válida
    const [year, month, day] = dateStr.split('-').map(Number);
    const testDate = new Date(year, month - 1, day);

    if (testDate.getFullYear() === year &&
        testDate.getMonth() === month - 1 &&
        testDate.getDate() === day) {
      return dateStr; // Data válida, retornar string ISO
    }
    return null; // Data inválida
  }

  // Formato brasileiro (DD/MM/YYYY) - converter para ISO string
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [day, month, year] = dateStr.split('/').map(Number);

    // Validar se é uma data válida
    const testDate = new Date(year, month - 1, day);
    if (testDate.getFullYear() === year &&
        testDate.getMonth() === month - 1 &&
        testDate.getDate() === day) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    return null; // Data inválida
  }

  return null; // Formato não reconhecido
};

const parseBooleanField = (value) => {
  if (!value) return false;
  const str = value.toString().toLowerCase().trim();
  return ['true', 'sim', '1', 'yes'].includes(str);
};

const cleanOldCache = () => {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  for (const [key, value] of importCache.entries()) {
    if (value.timestamp < oneHourAgo) {
      importCache.delete(key);
    }
  }
};

const calculateProcessingTime = (importId) => {
  const status = importStatusCache.get(importId);
  if (!status || !status.completedAt) return '00:00:00';

  const startTime = status.startedAt || new Date();
  const endTime = status.completedAt;
  const diffMs = endTime - startTime;

  const hours = Math.floor(diffMs / 3600000);
  const minutes = Math.floor((diffMs % 3600000) / 60000);
  const seconds = Math.floor((diffMs % 60000) / 1000);

  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

module.exports = {
  processFile,
  validateData: getValidationResult, // Alias para compatibilidade
  executeImport,
  getImportStatus,
  getValidationResult,
  parseDate,
  BATCH_SIZE,
  CACHE_TTL
};
