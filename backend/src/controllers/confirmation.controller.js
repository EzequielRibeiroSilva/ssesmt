const confirmationService = require('../services/confirmationService');
const geocodingService = require('../services/geocoding.service');
const { DigitalConfirmation } = require('../models');
const AuditService = require('../services/auditService');

/**
 * Validar token de confirmação (rota pública)
 */
exports.validateToken = async (req, res, next) => {
  try {
    const { token } = req.params;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Token é obrigatório'
      });
    }

    const validation = await confirmationService.validateToken(token);

    return res.status(200).json({
      success: validation.valid,
      data: validation.valid ? validation.confirmation : null,
      error: validation.error || null,
      meta: {
        alreadyConfirmed: validation.alreadyConfirmed || false,
        expired: validation.expired || false,
        blocked: validation.blocked || false,
        confirmedAt: validation.confirmedAt || null,
        expiresAt: validation.expiresAt || null
      }
    });
  } catch (error) {
    console.error('❌ Erro ao validar token:', error);
    next(error);
  }
};

/**
 * Processar confirmação (rota pública)
 */
exports.processConfirmation = async (req, res, next) => {
  console.log('🚀 CONTROLLER EXECUTADO - processConfirmation');
  try {
    const { token } = req.params;
    const { cpf: matricula, geolocation } = req.body; // Renomeando para clareza

    console.log('🔍 DEBUG - Dados recebidos:', {
      token,
      matricula,
      hasGeolocation: !!geolocation,
      body: req.body,
      params: req.params
    });

    if (!token || !matricula) {
      console.log('❌ Erro de validação:', { token: !!token, matricula: !!matricula });
      return res.status(400).json({
        success: false,
        message: 'Token e matrícula são obrigatórios'
      });
    }

    // Limpar matrícula (remover espaços extras)
    const cleanMatricula = matricula.trim();

    if (!cleanMatricula) {
      return res.status(400).json({
        success: false,
        message: 'Matrícula não pode estar vazia'
      });
    }

    // Coletar metadados da requisição
    const metadata = {
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      geolocation: geolocation || null,
      timestamp: new Date(),
      method: 'web'
    };

    const result = await confirmationService.processConfirmation(token, cleanMatricula, metadata);

    if (result.success) {
      // Log de auditoria para confirmação bem-sucedida
      try {
        await AuditService.log({
          user: { 
            id: 'public', 
            email: 'confirmacao-digital', 
            companyId: null 
          },
          action: 'DIGITAL_CONFIRMATION',
          resourceType: 'CONFIRMATION',
          resourceId: result.confirmation.id,
          resourceName: `Confirmação ${result.confirmation.type}`,
          description: `Confirmação digital processada para funcionário ${result.confirmation.employee.name} (${result.confirmation.employee.matricula})`,
          req,
          success: true
        });
      } catch (auditError) {
        console.error('Erro no log de auditoria:', auditError);
      }
    }

    return res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    console.error('❌ Erro ao processar confirmação:', error);
    next(error);
  }
};

/**
 * Criar confirmação de EPI (rota privada)
 */
exports.createEpiConfirmation = async (req, res, next) => {
  try {
    console.log('🚀 [EPI CONFIRMATION] Iniciando criação de confirmação:', {
      body: req.body,
      user: req.user?.id
    });

    const {
      employeeId,
      documentId,
      whatsappNumber,
      expirationDays
    } = req.body;

    if (!employeeId || !documentId || !whatsappNumber) {
      console.log('❌ [EPI CONFIRMATION] Campos obrigatórios faltando:', {
        employeeId: !!employeeId,
        documentId: !!documentId,
        whatsappNumber: !!whatsappNumber
      });
      return res.status(400).json({
        success: false,
        message: 'employeeId, documentId e whatsappNumber são obrigatórios'
      });
    }

    // Validar WhatsApp
    console.log('📱 [EPI CONFIRMATION] Validando WhatsApp:', {
      original: whatsappNumber,
      cleaned: whatsappNumber.replace(/\s/g, '')
    });

    const whatsappRegex = /^\+?[1-9]\d{1,14}$/;
    if (!whatsappRegex.test(whatsappNumber.replace(/\s/g, ''))) {
      console.log('❌ [EPI CONFIRMATION] WhatsApp inválido:', whatsappNumber);
      return res.status(400).json({
        success: false,
        message: 'Número de WhatsApp inválido'
      });
    }

    console.log('✅ [EPI CONFIRMATION] WhatsApp válido');

    // Obter companyId baseado no tipo de usuário
    console.log('🏢 [EPI CONFIRMATION] Buscando empresa do usuário:', req.user.id, 'tipo:', req.user.type);
    const { Company, Employee } = require('../models');

    let companyId;

    if (req.user.type === 'auxiliar') {
      // Para auxiliares, obter empresa através do colaborador
      console.log('👤 [EPI CONFIRMATION] Usuário auxiliar - buscando empresa via colaborador');
      const employee = await Employee.findByPk(employeeId);
      if (!employee) {
        console.log('❌ [EPI CONFIRMATION] Colaborador não encontrado:', employeeId);
        return res.status(404).json({
          success: false,
          message: 'Colaborador não encontrado'
        });
      }
      companyId = employee.CompanyId;
      console.log('✅ [EPI CONFIRMATION] Empresa obtida via colaborador:', companyId);
    } else {
      // Para usuários comuns, buscar empresa diretamente
      console.log('🏢 [EPI CONFIRMATION] Usuário comum - buscando empresa diretamente');
      const company = await Company.findOne({
        where: { UserId: req.user.id }
      });

      if (!company) {
        console.log('❌ [EPI CONFIRMATION] Empresa não encontrada para usuário:', req.user.id);
        return res.status(404).json({
          success: false,
          message: 'Empresa não encontrada para este usuário'
        });
      }

      companyId = company.id;
      console.log('✅ [EPI CONFIRMATION] Empresa encontrada:', {
        companyId: company.id,
        companyName: company.name
      });
    }

    console.log('🚀 [EPI CONFIRMATION] Chamando serviço de confirmação com parâmetros:', {
      employeeId,
      documentId,
      whatsappNumber,
      companyId,
      unitId: req.body.unitId || null,
      expirationDays: expirationDays || 7
    });

    const result = await confirmationService.createEpiConfirmation({
      employeeId,
      documentId,
      whatsappNumber,
      companyId,
      unitId: req.body.unitId || null,
      expirationDays: expirationDays || 7
    });

    console.log('📥 [EPI CONFIRMATION] Resultado do serviço:', result);

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'CREATE_EPI_CONFIRMATION',
      resourceType: 'CONFIRMATION',
      resourceId: result.confirmationId,
      description: `Confirmação digital de EPI criada para funcionário ${employeeId}`,
      newValues: { employeeId, documentId, whatsappNumber },
      req,
      success: result.success
    });

    console.log('✅ [EPI CONFIRMATION] Retornando resposta de sucesso');

    return res.status(201).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('❌ Erro ao criar confirmação de EPI:', error);
    next(error);
  }
};

/**
 * Criar confirmação de treinamento (rota privada)
 */
exports.createTrainingConfirmation = async (req, res, next) => {
  try {
    const {
      employeeId,
      documentId,
      whatsappNumber,
      expirationDays
    } = req.body;

    if (!employeeId || !documentId || !whatsappNumber) {
      return res.status(400).json({
        success: false,
        message: 'employeeId, documentId e whatsappNumber são obrigatórios'
      });
    }

    // Obter companyId baseado no tipo de usuário
    const { Company, Employee } = require('../models');

    let companyId;

    if (req.user.type === 'auxiliar') {
      // Para auxiliares, obter empresa através do colaborador
      const employee = await Employee.findByPk(employeeId);
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Colaborador não encontrado'
        });
      }
      companyId = employee.CompanyId;
    } else {
      // Para usuários comuns, buscar empresa diretamente
      const company = await Company.findOne({
        where: { UserId: req.user.id }
      });

      if (!company) {
        return res.status(404).json({
          success: false,
          message: 'Empresa não encontrada para este usuário'
        });
      }

      companyId = company.id;
    }

    const result = await confirmationService.createTrainingConfirmation({
      employeeId,
      documentId,
      whatsappNumber,
      companyId,
      unitId: req.body.unitId || null,
      expirationDays: expirationDays || 7
    });

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'CREATE_TRAINING_CONFIRMATION',
      resourceType: 'CONFIRMATION',
      resourceId: result.confirmationId,
      description: `Confirmação digital de treinamento criada para funcionário ${employeeId}`,
      newValues: { employeeId, documentId, whatsappNumber },
      req,
      success: result.success
    });

    return res.status(201).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('❌ Erro ao criar confirmação de treinamento:', error);
    next(error);
  }
};

/**
 * Criar confirmação de ficha de EPI (rota privada)
 */
exports.createFichaConfirmation = async (req, res, next) => {
  try {
    const {
      employeeId,
      email,
      expirationDays
    } = req.body;

    if (!employeeId || !email) {
      return res.status(400).json({
        success: false,
        message: 'employeeId e email são obrigatórios'
      });
    }

    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Email inválido'
      });
    }

    // Obter companyId baseado no tipo de usuário
    const { Company, Employee } = require('../models');

    let companyId;

    if (req.user.type === 'auxiliar') {
      // Para auxiliares, obter empresa através do colaborador
      const employee = await Employee.findByPk(employeeId);
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Colaborador não encontrado'
        });
      }
      companyId = employee.CompanyId;
    } else {
      // Para usuários comuns, buscar empresa diretamente
      const company = await Company.findOne({
        where: { UserId: req.user.id }
      });

      if (!company) {
        return res.status(404).json({
          success: false,
          message: 'Empresa não encontrada para este usuário'
        });
      }

      companyId = company.id;
    }

    const result = await confirmationService.createFichaConfirmation({
      employeeId,
      email,
      companyId,
      unitId: req.body.unitId || null,
      expirationDays: expirationDays || 7
    });

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'CREATE_FICHA_CONFIRMATION',
      resourceType: 'CONFIRMATION',
      resourceId: result.confirmationId,
      description: `Confirmação digital de ficha de EPI criada para funcionário ${employeeId}`,
      newValues: { employeeId, email },
      req,
      success: result.success
    });

    return res.status(201).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('❌ Erro ao criar confirmação de ficha:', error);
    next(error);
  }
};

/**
 * Listar confirmações com filtros (rota privada)
 */
exports.getConfirmations = async (req, res, next) => {
  try {
    const { unitId, type, status, page = 1, limit = 50 } = req.query;

    // Encontrar a empresa do usuário
    const { Company } = require('../models');
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    const result = await confirmationService.getConfirmations(
      company.id,
      { unitId, type, status, page: parseInt(page), limit: parseInt(limit) }
    );

    return res.status(200).json({
      success: true,
      count: result.count,
      totalPages: Math.ceil(result.count / limit),
      currentPage: parseInt(page),
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Erro ao buscar confirmações:', error);
    next(error);
  }
};

/**
 * Listar confirmações pendentes (rota privada)
 */
exports.getPendingConfirmations = async (req, res, next) => {
  try {
    const { unitId } = req.query;

    // Encontrar a empresa do usuário
    const { Company } = require('../models');
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    const confirmations = await confirmationService.getPendingConfirmations(
      company.id,
      unitId || null
    );

    return res.status(200).json({
      success: true,
      count: confirmations.length,
      data: confirmations
    });
  } catch (error) {
    console.error('❌ Erro ao buscar confirmações pendentes:', error);
    next(error);
  }
};

/**
 * Reenviar confirmação (rota privada)
 */
exports.resendConfirmation = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da confirmação é obrigatório'
      });
    }

    const result = await confirmationService.resendConfirmation(id);

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'RESEND_CONFIRMATION',
      resourceType: 'CONFIRMATION',
      resourceId: id,
      description: `Email de confirmação reenviado`,
      req,
      success: result.success
    });

    return res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('❌ Erro ao reenviar confirmação:', error);
    next(error);
  }
};

/**
 * Obter estatísticas de confirmações (rota privada)
 */
exports.getConfirmationStats = async (req, res, next) => {
  try {
    const { unitId } = req.query;

    // Obter CompanyId do usuário
    const companyId = req.user.Company?.id;

    if (!companyId) {
      return res.status(400).json({
        success: false,
        message: 'Empresa não encontrada para o usuário'
      });
    }

    const whereClause = {
      CompanyId: companyId
    };

    if (unitId) {
      whereClause.UnitId = unitId;
    }

    const stats = await DigitalConfirmation.findAll({
      where: whereClause,
      attributes: [
        'status',
        'type',
        [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count']
      ],
      group: ['status', 'type'],
      raw: true
    });

    // Organizar estatísticas
    const organized = {
      total: 0,
      byStatus: {
        pending: 0,
        confirmed: 0,
        expired: 0,
        failed: 0
      },
      byType: {
        EPI: 0,
        TRAINING: 0,
        ALERT: 0,
        AUDIT: 0
      }
    };

    stats.forEach(stat => {
      const count = parseInt(stat.count);
      organized.total += count;
      organized.byStatus[stat.status] = (organized.byStatus[stat.status] || 0) + count;
      organized.byType[stat.type] = (organized.byType[stat.type] || 0) + count;
    });

    // Retornar no formato esperado pelo frontend
    const result = {
      total: organized.total,
      pending: organized.byStatus.pending || 0,
      confirmed: organized.byStatus.confirmed || 0,
      expired: organized.byStatus.expired || 0,
      failed: organized.byStatus.failed || 0,
      byType: organized.byType
    };

    return res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('❌ Erro ao buscar estatísticas:', error);
    next(error);
  }
};

/**
 * Limpar confirmações expiradas (rota privada - admin)
 */
exports.cleanupExpired = async (req, res, next) => {
  try {
    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem executar esta ação.'
      });
    }

    const cleanedCount = await confirmationService.cleanupExpiredConfirmations();

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'CLEANUP_EXPIRED_CONFIRMATIONS',
      resourceType: 'SYSTEM',
      description: `Limpeza de confirmações expiradas executada. ${cleanedCount} registros atualizados.`,
      req,
      success: true
    });

    return res.status(200).json({
      success: true,
      message: `${cleanedCount} confirmações expiradas foram marcadas`,
      data: { cleanedCount }
    });
  } catch (error) {
    console.error('❌ Erro ao limpar confirmações expiradas:', error);
    next(error);
  }
};

/**
 * Buscar confirmação de ficha por employeeId
 */
exports.getFichaConfirmationByEmployee = async (req, res, next) => {
  try {
    const { employeeId } = req.params;
    const user = req.user;

    console.log(`🔍 Buscando confirmação de ficha para funcionário: ${employeeId}`);

    // Validar employeeId
    if (!employeeId) {
      return res.status(400).json({
        success: false,
        message: 'employeeId é obrigatório'
      });
    }

    // Buscar empresa do usuário
    const { Company } = require('../models');
    const company = await Company.findOne({
      where: { UserId: user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    const result = await confirmationService.getFichaConfirmationByEmployee(employeeId);

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'GET_FICHA_CONFIRMATION',
      resourceType: 'CONFIRMATION',
      resourceId: employeeId,
      description: `Busca por confirmação de ficha do funcionário ${employeeId}`,
      newValues: { employeeId },
      req,
      success: result.found
    });

    return res.status(200).json({
      success: true,
      found: result.found,
      confirmation: result.confirmation
    });

  } catch (error) {
    console.error('❌ Erro ao buscar confirmação de ficha:', error);
    next(error);
  }
};

/**
 * Buscar confirmação por código de verificação
 */
exports.searchByCode = async (req, res, next) => {
  try {
    const { code } = req.params;
    const user = req.user;

    console.log(`🔍 Buscando confirmação pelo código: ${code}`);

    // Validar formato do código
    if (!code || !code.startsWith('CONF-')) {
      return res.status(400).json({
        success: false,
        message: 'Código de confirmação inválido'
      });
    }

    // Buscar empresa do usuário
    const { Company } = require('../models');
    const company = await Company.findOne({
      where: { UserId: user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    const result = await confirmationService.searchByVerificationCode(code, company.id);

    if (!result.success) {
      return res.status(404).json({
        success: false,
        message: result.message
      });
    }

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'SEARCH_CONFIRMATION',
      resourceType: 'CONFIRMATION',
      resourceId: result.data.id,
      description: `Busca por confirmação com código ${code}`,
      newValues: { searchCode: code },
      req,
      success: true
    });

    return res.status(200).json({
      success: true,
      data: result.data
    });

  } catch (error) {
    console.error('❌ Erro ao buscar confirmação por código:', error);
    next(error);
  }
};

/**
 * Download do card de confirmação
 */
exports.downloadConfirmationCard = async (req, res, next) => {
  try {
    const { code } = req.params;
    const user = req.user;

    console.log(`📄 Gerando card de confirmação para código: ${code}`);

    // Validar formato do código
    if (!code || !code.startsWith('CONF-')) {
      return res.status(400).json({
        success: false,
        message: 'Código de confirmação inválido'
      });
    }

    // Buscar empresa do usuário
    const { Company } = require('../models');
    const company = await Company.findOne({
      where: { UserId: user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Buscar dados da confirmação
    const result = await confirmationService.searchByVerificationCode(code, company.id);

    if (!result.success) {
      return res.status(404).json({
        success: false,
        message: result.message
      });
    }

    // Gerar PDF do card usando o serviço
    const confirmationCardService = require('../services/confirmationCardService');
    const pdfBuffer = await confirmationCardService.generateConfirmationCardPDF(result.data);

    // Configurar headers para download
    const fileName = `card_confirmacao_${code}_${Date.now()}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'no-cache');

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'DOWNLOAD_CONFIRMATION_CARD',
      resourceType: 'CONFIRMATION',
      resourceId: result.data.id,
      description: `Download do card de confirmação ${code}`,
      newValues: { downloadCode: code },
      req,
      success: true
    });

    console.log(`✅ Card de confirmação gerado com sucesso: ${fileName}`);

    // Enviar PDF
    res.send(pdfBuffer);

  } catch (error) {
    console.error('❌ Erro ao gerar card de confirmação:', error);
    next(error);
  }
};

/**
 * Processar geocodificação em lote para confirmações pendentes
 */
exports.processGeocodingBatch = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;

    // Verificar se é admin
    if (req.user.type !== 'admin' && req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem executar esta ação.'
      });
    }

    console.log(`🗺️ Iniciando processamento de geocodificação em lote (limite: ${limit})`);

    const results = await geocodingService.processPendingGeocodings(parseInt(limit));

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'PROCESS_GEOCODING_BATCH',
      resourceType: 'SYSTEM',
      description: `Processamento de geocodificação em lote executado. ${results.processed} confirmações processadas, ${results.success} sucessos, ${results.failed} falhas.`,
      newValues: results,
      req,
      success: true
    });

    return res.status(200).json({
      success: true,
      message: 'Processamento de geocodificação concluído',
      data: results
    });

  } catch (error) {
    console.error('❌ Erro no processamento de geocodificação em lote:', error);
    next(error);
  }
};
