const { PCMSO, PGR, Company, Unit, ExamType, PCMSOSectorExam, PCMSOFunctionExam, Sector, Function } = require('../models');
const { Op } = require('sequelize');
const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

/**
 * Criar novo PCMSO vinculado a um PGR
 */
const createPCMSO = async (req, res) => {
  try {
    const debugSST = process.env.DEBUG_SST === 'true';

    if (debugSST) {
      console.log(`🚀 [${req.id}] [PCMSO][CREATE] Iniciando criação de PCMSO`);
      console.log(`📥 [${req.id}] [PCMSO][CREATE] Dados recebidos:`, req.body);
    } else {
      console.log('🚀 [PCMSO CONTROLLER] Iniciando criação de PCMSO');
      console.log('📥 [PCMSO CONTROLLER] Dados recebidos:', req.body);
    }
    const {
      pgrId,
      identificador,
      dataElaboracao,
      dataValidade,
      responsavelTecnico,
      cargoResponsavel,
      crmResponsavel,
      observacoes,
      dataProximaRevisao,
      totalColaboradores,
      periodicidadeExames
    } = req.body;

    // Parse dos objetos JSON se vieram como string
    let examsPorSetor = {};
    let examsPorFuncao = {};

    try {
      examsPorSetor = req.body.examsPorSetor ?
        (typeof req.body.examsPorSetor === 'string' ?
          JSON.parse(req.body.examsPorSetor) :
          req.body.examsPorSetor) : {};
    } catch (e) {
      console.error('Erro ao fazer parse de examsPorSetor:', e);
    }

    try {
      examsPorFuncao = req.body.examsPorFuncao ?
        (typeof req.body.examsPorFuncao === 'string' ?
          JSON.parse(req.body.examsPorFuncao) :
          req.body.examsPorFuncao) : {};
    } catch (e) {
      console.error('Erro ao fazer parse de examsPorFuncao:', e);
    }

    if (process.env.DEBUG_SST === 'true') {
      console.log(`🔍 [${req.id}] [PCMSO][CREATE] Exames por setor:`, examsPorSetor);
      console.log(`🔍 [${req.id}] [PCMSO][CREATE] Exames por função:`, examsPorFuncao);
    }

    console.log('🔍 [PCMSO CONTROLLER] Exames recebidos:', {
      examsPorSetor,
      examsPorFuncao,
      examsPorSetorKeys: Object.keys(examsPorSetor),
      examsPorFuncaoKeys: Object.keys(examsPorFuncao)
    });

    // Validar se PGR existe e buscar dados
    console.log('🔍 [PCMSO CONTROLLER] Buscando PGR:', pgrId);
    const pgr = await PGR.findByPk(pgrId, {
      include: [
        { model: Company, as: 'company' },
        { model: Unit, as: 'unit' }
      ]
    });

    if (!pgr) {
      console.log('❌ [PCMSO CONTROLLER] PGR não encontrado:', pgrId);
      return res.status(404).json({
        success: false,
        message: 'PGR não encontrado'
      });
    }

    console.log('✅ [PCMSO CONTROLLER] PGR encontrado:', pgr.identificador);

    // Verificar se já existe PCMSO para este PGR
    console.log('🔍 [PCMSO CONTROLLER] Verificando PCMSO existente para PGR:', pgrId);
    const existingPCMSO = await PCMSO.findOne({ where: { pgrId } });
    if (existingPCMSO) {
      console.log('⚠️ [PCMSO CONTROLLER] PCMSO já existe para este PGR:', existingPCMSO.identificador);
      console.log('🔄 [PCMSO CONTROLLER] Redirecionando para atualização...');

      // Redirecionar para atualização em vez de criar novo
      return res.status(409).json({
        success: false,
        message: 'PCMSO já existe para este PGR',
        action: 'update',
        pcmsoId: existingPCMSO.id,
        existingPCMSO: {
          id: existingPCMSO.id,
          identificador: existingPCMSO.identificador
        }
      });
    }

    // Verificar se identificador já existe
    console.log('🔍 [PCMSO CONTROLLER] Verificando identificador:', identificador);
    const existingIdentifier = await PCMSO.findOne({ where: { identificador } });
    if (existingIdentifier) {
      console.log('❌ [PCMSO CONTROLLER] Identificador já existe:', identificador);
      return res.status(400).json({
        success: false,
        message: 'Identificador já existe'
      });
    }

    // Preparar dados do PCMSO
    const pcmsoData = {
      identificador,
      pgrId,
      companyId: pgr.companyId, // Herda do PGR
      unitId: pgr.unitId, // Herda do PGR
      dataElaboracao,
      dataValidade: dataValidade || pgr.dataValidade, // Herda do PGR se não informado
      responsavelTecnico,
      cargoResponsavel,
      crmResponsavel,
      observacoes,
      dataProximaRevisao: dataProximaRevisao && dataProximaRevisao.trim() !== '' ? dataProximaRevisao : null,
      totalColaboradores: totalColaboradores || 0,
      periodicidadeExames: periodicidadeExames || 'anual'
    };

    // Adicionar arquivo se foi enviado
    if (req.file) {
      pcmsoData.documentoPath = req.file.path;
      pcmsoData.documentoNome = req.file.originalname;
    }

    // Criar PCMSO
    console.log('🚀 [PCMSO CONTROLLER] Criando PCMSO com dados:', pcmsoData);
    const pcmso = await PCMSO.create(pcmsoData);
    console.log('✅ [PCMSO CONTROLLER] PCMSO criado com ID:', pcmso.id);

    // Processar exames por setor se fornecidos
    console.log('🔍 [PCMSO CONTROLLER] Processando exames por setor...');
    if (examsPorSetor && Object.keys(examsPorSetor).length > 0) {
      console.log('✅ [PCMSO CONTROLLER] Exames por setor encontrados:', Object.keys(examsPorSetor).length);
      for (const [sectorId, exams] of Object.entries(examsPorSetor)) {
        console.log(`🔍 [PCMSO CONTROLLER] Processando setor ${sectorId} com ${exams?.length || 0} exames`);
        if (exams && exams.length > 0) {
          for (const exam of exams) {
            console.log('🔍 [PCMSO CONTROLLER] Criando exame por setor:', exam);
            try {
              const sectorExam = await PCMSOSectorExam.create({
                pcmsoId: pcmso.id,
                sectorId: sectorId,
                examTypeId: exam.examTypeId,
                periodicidade: exam.periodicidade || 'anual',
                obrigatorio: exam.obrigatorio || false,
                tiposASO: Array.isArray(exam.tiposASO) ? exam.tiposASO : ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
                observacoes: exam.observacoes || ''
              });
              console.log('✅ [PCMSO CONTROLLER] Exame por setor criado com sucesso:', sectorExam.id);
            } catch (examError) {
              console.error('❌ [PCMSO CONTROLLER] Erro ao criar exame por setor:', examError);
              throw examError;
            }
          }
        }
      }
    } else {
      console.log('⚠️ [PCMSO CONTROLLER] Nenhum exame por setor fornecido');
    }

    // Processar exames por função se fornecidos
    console.log('🔍 [PCMSO CONTROLLER] Processando exames por função...');
    if (examsPorFuncao && Object.keys(examsPorFuncao).length > 0) {
      console.log('✅ [PCMSO CONTROLLER] Exames por função encontrados:', Object.keys(examsPorFuncao).length);
      for (const [functionId, exams] of Object.entries(examsPorFuncao)) {
        console.log(`🔍 [PCMSO CONTROLLER] Processando função ${functionId} com ${exams?.length || 0} exames`);
        if (exams && exams.length > 0) {
          for (const exam of exams) {
            console.log('🔍 [PCMSO CONTROLLER] Criando exame por função:', exam);
            try {
              const functionExam = await PCMSOFunctionExam.create({
                pcmsoId: pcmso.id,
                functionId: functionId,
                examTypeId: exam.examTypeId,
                periodicidade: exam.periodicidade || 'anual',
                obrigatorio: exam.obrigatorio || false,
                tiposASO: Array.isArray(exam.tiposASO) ? exam.tiposASO : ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
                observacoes: exam.observacoes || ''
              });
              console.log('✅ [PCMSO CONTROLLER] Exame por função criado com sucesso:', functionExam.id);
            } catch (examError) {
              console.error('❌ [PCMSO CONTROLLER] Erro ao criar exame por função:', examError);
              throw examError;
            }
          }
        }
      }
    } else {
      console.log('⚠️ [PCMSO CONTROLLER] Nenhum exame por função fornecido');
    }

    // Buscar PCMSO criado com associações completas (incluindo exames)
    console.log('🔍 [PCMSO CONTROLLER] Buscando PCMSO criado com associações...');
    const pcmsoCompleto = await PCMSO.findByPk(pcmso.id, {
      include: [
        { model: PGR, as: 'pgr' },
        { model: Company, as: 'company' },
        { model: Unit, as: 'unit' },
        {
          model: PCMSOSectorExam,
          as: 'sectorExams',
          include: [
            {
              model: ExamType,
              as: 'examType',
              attributes: ['id', 'nome', 'descricao', 'categoria']
            },
            {
              model: Sector,
              as: 'sector',
              attributes: ['id', 'name']
            }
          ]
        },
        {
          model: PCMSOFunctionExam,
          as: 'functionExams',
          include: [
            {
              model: ExamType,
              as: 'examType',
              attributes: ['id', 'nome', 'descricao', 'categoria']
            },
            {
              model: Function,
              as: 'function',
              attributes: ['id', 'name']
            }
          ]
        }
      ]
    });
    console.log('✅ [PCMSO CONTROLLER] PCMSO completo recuperado com exames');

    logger.info(`PCMSO criado: ${pcmso.identificador} para PGR: ${pgr.identificador}`);

    console.log('📤 [PCMSO CONTROLLER] Enviando resposta de sucesso');
    res.status(201).json({
      success: true,
      message: 'PCMSO criado com sucesso',
      data: pcmsoCompleto
    });

  } catch (error) {
    logger.error('Erro ao criar PCMSO:', error);
    
    // Remover arquivo se houve erro
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Buscar PCMSO por ID do PGR
 */
const getPCMSOByPGR = async (req, res) => {
  try {
    const { pgrId } = req.params;

    const pcmso = await PCMSO.findOne({
      where: { pgrId },
      include: [
        { model: PGR, as: 'pgr' },
        { model: Company, as: 'company' },
        { model: Unit, as: 'unit' }
      ]
    });

    if (!pcmso) {
      return res.status(404).json({
        success: false,
        message: 'PCMSO não encontrado para este PGR'
      });
    }

    res.json({
      success: true,
      data: pcmso
    });

  } catch (error) {
    logger.error('Erro ao buscar PCMSO por PGR:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Buscar PCMSO por ID
 */
const getPCMSOById = async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🔍 [DEBUG] getPCMSOById chamado para ID:', id);

    const pcmso = await PCMSO.findByPk(id, {
      include: [
        { model: PGR, as: 'pgr' },
        { model: Company, as: 'company' },
        { model: Unit, as: 'unit' },
        {
          model: PCMSOSectorExam,
          as: 'sectorExams',
          include: [
            {
              model: ExamType,
              as: 'examType',
              attributes: ['id', 'nome', 'descricao', 'categoria']
            },
            {
              model: Sector,
              as: 'sector',
              attributes: ['id', 'name']
            }
          ]
        },
        {
          model: PCMSOFunctionExam,
          as: 'functionExams',
          include: [
            {
              model: ExamType,
              as: 'examType',
              attributes: ['id', 'nome', 'descricao', 'categoria']
            },
            {
              model: Function,
              as: 'function',
              attributes: ['id', 'name']
            }
          ]
        }
      ]
    });

    // DEBUG DETALHADO DO RETORNO
    console.log('🔍 [DEBUG] PCMSO encontrado:', !!pcmso);
    if (pcmso) {
      console.log('🔍 [DEBUG] PCMSO ID:', pcmso.id);
      console.log('🔍 [DEBUG] PCMSO identificador:', pcmso.identificador);
      console.log('🔍 [DEBUG] sectorExams count:', pcmso.sectorExams?.length || 0);
      console.log('🔍 [DEBUG] functionExams count:', pcmso.functionExams?.length || 0);

      if (pcmso.sectorExams?.length > 0) {
        console.log('🔍 [DEBUG] sectorExams detalhado:', JSON.stringify(pcmso.sectorExams, null, 2));
      } else {
        console.log('🔍 [DEBUG] Nenhum sectorExam encontrado');
      }

      if (pcmso.functionExams?.length > 0) {
        console.log('🔍 [DEBUG] functionExams detalhado:', JSON.stringify(pcmso.functionExams, null, 2));
      } else {
        console.log('🔍 [DEBUG] Nenhum functionExam encontrado');
      }
    }

    if (!pcmso) {
      return res.status(404).json({
        success: false,
        message: 'PCMSO não encontrado'
      });
    }

    res.json({
      success: true,
      data: pcmso
    });

  } catch (error) {
    logger.error('Erro ao buscar PCMSO:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Listar PCMSOs por empresa
 */
const getPCMSOsByCompany = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { page = 1, limit = 10, status } = req.query;

    const whereClause = { companyId };
    if (status) {
      whereClause.status = status;
    }

    const offset = (page - 1) * limit;

    const { count, rows: pcmsos } = await PCMSO.findAndCountAll({
      where: whereClause,
      include: [
        { model: PGR, as: 'pgr' },
        { model: Company, as: 'company' },
        { model: Unit, as: 'unit' }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      success: true,
      data: pcmsos,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / limit)
      }
    });

  } catch (error) {
    logger.error('Erro ao listar PCMSOs por empresa:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Listar PCMSOs por unidade
 */
const getPCMSOsByUnit = async (req, res) => {
  try {
    const { unitId } = req.params;
    const { page = 1, limit = 10, status } = req.query;

    const whereClause = { unitId };
    if (status) {
      whereClause.status = status;
    }

    const offset = (page - 1) * limit;

    const { count, rows: pcmsos } = await PCMSO.findAndCountAll({
      where: whereClause,
      include: [
        { model: PGR, as: 'pgr' },
        { model: Company, as: 'company' },
        { model: Unit, as: 'unit' }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      success: true,
      data: pcmsos,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / limit)
      }
    });

  } catch (error) {
    logger.error('Erro ao listar PCMSOs por unidade:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Atualizar PCMSO
 */
const updatePCMSO = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      identificador,
      dataElaboracao,
      dataValidade,
      responsavelTecnico,
      cargoResponsavel,
      crmResponsavel,
      observacoes,
      dataProximaRevisao,
      totalColaboradores,
      periodicidadeExames
    } = req.body;

    // Parse dos objetos JSON de exames se vieram como string
    let examsPorSetor = {};
    let examsPorFuncao = {};

    try {
      console.log('🔍 [DEBUG] examsPorSetor raw:', req.body.examsPorSetor);
      console.log('🔍 [DEBUG] examsPorSetor type:', typeof req.body.examsPorSetor);

      if (req.body.examsPorSetor) {
        if (typeof req.body.examsPorSetor === 'string') {
          examsPorSetor = JSON.parse(req.body.examsPorSetor);
        } else if (typeof req.body.examsPorSetor === 'object') {
          examsPorSetor = req.body.examsPorSetor;
        } else {
          console.log('🔍 [DEBUG] examsPorSetor toString:', req.body.examsPorSetor.toString());
          examsPorSetor = {};
        }
      } else {
        examsPorSetor = {};
      }
    } catch (e) {
      console.error('Erro ao fazer parse de examsPorSetor:', e);
      examsPorSetor = {};
    }

    try {
      console.log('🔍 [DEBUG] examsPorFuncao raw:', req.body.examsPorFuncao);
      console.log('🔍 [DEBUG] examsPorFuncao type:', typeof req.body.examsPorFuncao);

      if (req.body.examsPorFuncao) {
        if (typeof req.body.examsPorFuncao === 'string') {
          examsPorFuncao = JSON.parse(req.body.examsPorFuncao);
        } else if (typeof req.body.examsPorFuncao === 'object') {
          examsPorFuncao = req.body.examsPorFuncao;
        } else {
          console.log('🔍 [DEBUG] examsPorFuncao toString:', req.body.examsPorFuncao.toString());
          examsPorFuncao = {};
        }
      } else {
        examsPorFuncao = {};
      }
    } catch (e) {
      console.error('Erro ao fazer parse de examsPorFuncao:', e);
      examsPorFuncao = {};
    }

    console.log('🔍 [UPDATE PCMSO] Exames recebidos:', {
      examsPorSetor,
      examsPorFuncao,
      examsPorSetorKeys: Object.keys(examsPorSetor),
      examsPorFuncaoKeys: Object.keys(examsPorFuncao)
    });

    // DEBUG DETALHADO DOS EXAMES RECEBIDOS
    console.log('🔍 [DEBUG] examsPorSetor detalhado:', JSON.stringify(examsPorSetor, null, 2));
    console.log('🔍 [DEBUG] examsPorFuncao detalhado:', JSON.stringify(examsPorFuncao, null, 2));

    // Buscar PCMSO existente
    const pcmso = await PCMSO.findByPk(id);
    if (!pcmso) {
      return res.status(404).json({
        success: false,
        message: 'PCMSO não encontrado'
      });
    }

    // Verificar se identificador já existe (exceto o atual)
    if (identificador && identificador !== pcmso.identificador) {
      const existingIdentifier = await PCMSO.findOne({
        where: {
          identificador,
          id: { [Op.ne]: id }
        }
      });
      if (existingIdentifier) {
        return res.status(400).json({
          success: false,
          message: 'Identificador já existe'
        });
      }
    }

    // Preparar dados para atualização
    const updateData = {
      identificador: identificador || pcmso.identificador,
      dataElaboracao: dataElaboracao || pcmso.dataElaboracao,
      dataValidade: dataValidade || pcmso.dataValidade,
      responsavelTecnico: responsavelTecnico || pcmso.responsavelTecnico,
      cargoResponsavel: cargoResponsavel || pcmso.cargoResponsavel,
      crmResponsavel: crmResponsavel || pcmso.crmResponsavel,
      observacoes: observacoes || pcmso.observacoes,
      dataProximaRevisao: dataProximaRevisao || pcmso.dataProximaRevisao,
      totalColaboradores: totalColaboradores || pcmso.totalColaboradores,
      periodicidadeExames: periodicidadeExames || pcmso.periodicidadeExames
    };

    // Atualizar arquivo se foi enviado
    if (req.file) {
      // Remover arquivo antigo se existir
      if (pcmso.documentoPath && fs.existsSync(pcmso.documentoPath)) {
        fs.unlinkSync(pcmso.documentoPath);
      }

      updateData.documentoPath = req.file.path;
      updateData.documentoNome = req.file.originalname;
    }

    // Atualizar PCMSO
    await pcmso.update(updateData);

    // Atualizar exames se fornecidos
    if (Object.keys(examsPorSetor).length > 0 || Object.keys(examsPorFuncao).length > 0) {
      console.log('🔍 [UPDATE PCMSO] Atualizando exames...');

      // Remover exames existentes
      await PCMSOSectorExam.destroy({ where: { pcmsoId: id } });
      await PCMSOFunctionExam.destroy({ where: { pcmsoId: id } });

      // Processar exames por setor
      if (examsPorSetor && Object.keys(examsPorSetor).length > 0) {
        console.log('✅ [UPDATE PCMSO] Processando exames por setor...');
        for (const [sectorId, exams] of Object.entries(examsPorSetor)) {
          console.log(`🔍 [DEBUG] Processando setor ${sectorId} com exames:`, exams);
          if (exams && exams.length > 0) {
            for (const exam of exams) {
              console.log(`🔍 [DEBUG] Criando exame por setor:`, {
                pcmsoId: id,
                sectorId: sectorId,
                examTypeId: exam.examTypeId,
                periodicidade: exam.periodicidade || 'anual',
                obrigatorio: exam.obrigatorio || false,
                tiposASO: Array.isArray(exam.tiposASO) ? exam.tiposASO : ['admissional', 'periodico'],
                observacoes: exam.observacoes || ''
              });

              const createdSectorExam = await PCMSOSectorExam.create({
                pcmsoId: id,
                sectorId: sectorId,
                examTypeId: exam.examTypeId,
                periodicidade: exam.periodicidade || 'anual',
                obrigatorio: exam.obrigatorio || false,
                tiposASO: Array.isArray(exam.tiposASO) ? exam.tiposASO : ['admissional', 'periodico'],
                observacoes: exam.observacoes || ''
              });

              console.log(`✅ [DEBUG] Exame por setor criado:`, createdSectorExam.toJSON());
            }
          }
        }
      }

      // Processar exames por função
      if (examsPorFuncao && Object.keys(examsPorFuncao).length > 0) {
        console.log('✅ [UPDATE PCMSO] Processando exames por função...');
        for (const [functionId, exams] of Object.entries(examsPorFuncao)) {
          console.log(`🔍 [DEBUG] Processando função ${functionId} com exames:`, exams);
          if (exams && exams.length > 0) {
            for (const exam of exams) {
              console.log(`🔍 [DEBUG] Criando exame por função:`, {
                pcmsoId: id,
                functionId: functionId,
                examTypeId: exam.examTypeId,
                periodicidade: exam.periodicidade || 'anual',
                obrigatorio: exam.obrigatorio || false,
                tiposASO: Array.isArray(exam.tiposASO) ? exam.tiposASO : ['admissional', 'periodico'],
                observacoes: exam.observacoes || ''
              });

              const createdFunctionExam = await PCMSOFunctionExam.create({
                pcmsoId: id,
                functionId: functionId,
                examTypeId: exam.examTypeId,
                periodicidade: exam.periodicidade || 'anual',
                obrigatorio: exam.obrigatorio || false,
                tiposASO: Array.isArray(exam.tiposASO) ? exam.tiposASO : ['admissional', 'periodico'],
                observacoes: exam.observacoes || ''
              });

              console.log(`✅ [DEBUG] Exame por função criado:`, createdFunctionExam.toJSON());
            }
          }
        }
      }
    }

    // Buscar PCMSO atualizado com associações
    console.log('🔍 [DEBUG] Buscando PCMSO atualizado com associações...');
    const pcmsoAtualizado = await PCMSO.findByPk(id, {
      include: [
        { model: PGR, as: 'pgr' },
        { model: Company, as: 'company' },
        { model: Unit, as: 'unit' },
        {
          model: PCMSOSectorExam,
          as: 'sectorExams',
          include: [
            { model: ExamType, as: 'examType' },
            { model: Sector, as: 'sector' }
          ]
        },
        {
          model: PCMSOFunctionExam,
          as: 'functionExams',
          include: [
            { model: ExamType, as: 'examType' },
            { model: Function, as: 'function' }
          ]
        }
      ]
    });

    // DEBUG DETALHADO DO RETORNO
    console.log('🔍 [DEBUG] PCMSO atualizado encontrado:', !!pcmsoAtualizado);
    if (pcmsoAtualizado) {
      console.log('🔍 [DEBUG] sectorExams encontrados:', pcmsoAtualizado.sectorExams?.length || 0);
      console.log('🔍 [DEBUG] functionExams encontrados:', pcmsoAtualizado.functionExams?.length || 0);

      if (pcmsoAtualizado.sectorExams?.length > 0) {
        console.log('🔍 [DEBUG] Detalhes sectorExams:', JSON.stringify(pcmsoAtualizado.sectorExams, null, 2));
      }

      if (pcmsoAtualizado.functionExams?.length > 0) {
        console.log('🔍 [DEBUG] Detalhes functionExams:', JSON.stringify(pcmsoAtualizado.functionExams, null, 2));
      }
    }

    logger.info(`PCMSO atualizado: ${pcmso.identificador}`);

    res.json({
      success: true,
      message: 'PCMSO atualizado com sucesso',
      data: pcmsoAtualizado
    });

  } catch (error) {
    logger.error('Erro ao atualizar PCMSO:', error);

    // Remover arquivo se houve erro
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Excluir PCMSO
 */
const deletePCMSO = async (req, res) => {
  try {
    const { id } = req.params;

    const pcmso = await PCMSO.findByPk(id);
    if (!pcmso) {
      return res.status(404).json({
        success: false,
        message: 'PCMSO não encontrado'
      });
    }

    // Remover arquivo se existir
    if (pcmso.documentoPath && fs.existsSync(pcmso.documentoPath)) {
      fs.unlinkSync(pcmso.documentoPath);
    }

    await pcmso.destroy();

    logger.info(`PCMSO excluído: ${pcmso.identificador}`);

    res.json({
      success: true,
      message: 'PCMSO excluído com sucesso'
    });

  } catch (error) {
    logger.error('Erro ao excluir PCMSO:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Download do documento PCMSO
 */
const downloadPCMSO = async (req, res) => {
  try {
    const { id } = req.params;

    const pcmso = await PCMSO.findByPk(id);
    if (!pcmso) {
      return res.status(404).json({
        success: false,
        message: 'PCMSO não encontrado'
      });
    }

    if (!pcmso.documentoPath || !fs.existsSync(pcmso.documentoPath)) {
      return res.status(404).json({
        success: false,
        message: 'Documento não encontrado'
      });
    }

    const fileName = pcmso.documentoNome || `PCMSO-${pcmso.identificador}.pdf`;

    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Type', 'application/pdf');

    res.sendFile(path.resolve(pcmso.documentoPath));

  } catch (error) {
    logger.error('Erro ao fazer download do PCMSO:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Visualizar documento PCMSO (preview)
 */
const viewDocument = async (req, res) => {
  try {
    const { id } = req.params;

    console.log('🔍 [PCMSO VIEW] Tentando visualizar documento PCMSO ID:', id);
    console.log('🔍 [PCMSO VIEW] User Company ID:', req.userCompany?.id);

    // Buscar PCMSO e validar ownership
    const pcmso = await PCMSO.findByPk(id);

    if (!pcmso) {
      console.log('❌ [PCMSO VIEW] PCMSO não encontrado');
      return res.status(404).json({
        success: false,
        message: 'PCMSO não encontrado'
      });
    }

    // Validar ownership
    if (pcmso.companyId !== req.userCompany.id) {
      console.log('❌ [PCMSO VIEW] Usuário não tem permissão para acessar este PCMSO');
      return res.status(403).json({
        success: false,
        message: 'Você não tem permissão para acessar este documento'
      });
    }

    console.log('✅ [PCMSO VIEW] PCMSO encontrado e validado:', pcmso.identificador);

    console.log('🔍 [PCMSO VIEW] Verificando arquivo:', pcmso.documentoPath);
    console.log('🔍 [PCMSO VIEW] Arquivo existe?', fs.existsSync(pcmso.documentoPath));

    if (!pcmso.documentoPath || !fs.existsSync(pcmso.documentoPath)) {
      console.log('❌ [PCMSO VIEW] Arquivo não encontrado no caminho:', pcmso.documentoPath);
      return res.status(404).json({
        success: false,
        message: 'Documento não encontrado'
      });
    }

    const filePath = path.resolve(pcmso.documentoPath);

    // Definir content-type baseado na extensão
    const ext = path.extname(filePath).toLowerCase();
    let contentType = 'application/octet-stream';

    if (ext === '.pdf') {
      contentType = 'application/pdf';
    } else if (ext === '.doc' || ext === '.docx') {
      contentType = 'application/msword';
    }

    // Enviar arquivo para visualização inline
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', 'inline; filename="' + (pcmso.documentoNome || 'documento-pcmso.pdf') + '"');

    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

  } catch (error) {
    logger.error('Erro ao visualizar documento PCMSO:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Gerar próximo identificador único para PCMSO
 */
const generateIdentifier = async (req, res) => {
  try {
    const currentYear = new Date().getFullYear();

    // Buscar último PCMSO do ano atual
    const lastPCMSO = await PCMSO.findOne({
      where: {
        identificador: {
          [Op.like]: `PCMSO-${currentYear}-%`
        }
      },
      order: [['identificador', 'DESC']]
    });

    let nextNumber = 1;
    if (lastPCMSO) {
      const lastNumber = parseInt(lastPCMSO.identificador.split('-')[2]);
      nextNumber = lastNumber + 1;
    }

    const identifier = `PCMSO-${currentYear}-${nextNumber.toString().padStart(3, '0')}`;

    res.json({
      success: true,
      data: { identifier }
    });

  } catch (error) {
    logger.error('Erro ao gerar identificador PCMSO:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Buscar PCMSOs com alertas pendentes (vencendo/vencidos)
 */
const getPendingAlerts = async (req, res) => {
  try {
    const { companyId, unitId } = req.query;
    const hoje = new Date();
    const em30Dias = new Date();
    em30Dias.setDate(hoje.getDate() + 30);

    const whereClause = {
      [Op.or]: [
        { status: 'vencido' },
        {
          status: 'vencendo',
          dataValidade: {
            [Op.lte]: em30Dias
          }
        }
      ]
    };

    if (companyId) {
      whereClause.companyId = companyId;
    }

    if (unitId) {
      whereClause.unitId = unitId;
    }

    const pcmsos = await PCMSO.findAll({
      where: whereClause,
      include: [
        { model: PGR, as: 'pgr' },
        { model: Company, as: 'company' },
        { model: Unit, as: 'unit' }
      ],
      order: [['dataValidade', 'ASC']]
    });

    res.json({
      success: true,
      data: pcmsos
    });

  } catch (error) {
    logger.error('Erro ao buscar alertas PCMSO:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Adicionar exames a um setor no PCMSO
 */
const addSectorExams = async (req, res) => {
  try {
    const { pcmsoId } = req.params;
    const { sectorId, exams } = req.body;

    // Verificar se PCMSO existe e pertence à empresa do usuário
    const pcmso = await PCMSO.findOne({
      where: { id: pcmsoId, companyId: req.user.companyId }
    });

    if (!pcmso) {
      return res.status(404).json({
        success: false,
        message: 'PCMSO não encontrado'
      });
    }

    // Verificar se setor existe
    const sector = await Sector.findOne({
      where: { id: sectorId, companyId: req.user.companyId }
    });

    if (!sector) {
      return res.status(404).json({
        success: false,
        message: 'Setor não encontrado'
      });
    }

    const createdExams = [];

    for (const examData of exams) {
      const { examTypeId, periodicidade, obrigatorio, tiposASO, observacoes } = examData;

      // Verificar se o tipo de exame existe
      const examType = await ExamType.findByPk(examTypeId);
      if (!examType) {
        continue; // Pular exames inválidos
      }

      // Verificar se já existe este exame para este setor
      const existingExam = await PCMSOSectorExam.findOne({
        where: { pcmsoId, sectorId, examTypeId }
      });

      if (!existingExam) {
        const sectorExam = await PCMSOSectorExam.create({
          pcmsoId,
          sectorId,
          examTypeId,
          periodicidade: periodicidade || 'anual',
          obrigatorio: obrigatorio || false,
          tiposASO: tiposASO || ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
          observacoes: observacoes || null,
          ativo: true
        });

        createdExams.push(sectorExam);
      }
    }

    logger.info(`Exames adicionados ao setor ${sector.name} no PCMSO ${pcmso.identificador}`, {
      pcmsoId,
      sectorId,
      examCount: createdExams.length,
      userId: req.user.id
    });

    res.status(201).json({
      success: true,
      data: createdExams,
      message: `${createdExams.length} exame(s) adicionado(s) ao setor com sucesso`
    });

  } catch (error) {
    logger.error('Erro ao adicionar exames ao setor:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Adicionar exames a uma função no PCMSO
 */
const addFunctionExams = async (req, res) => {
  try {
    const { pcmsoId } = req.params;
    const { functionId, exams } = req.body;

    // Verificar se PCMSO existe e pertence à empresa do usuário
    const pcmso = await PCMSO.findOne({
      where: { id: pcmsoId, companyId: req.user.companyId }
    });

    if (!pcmso) {
      return res.status(404).json({
        success: false,
        message: 'PCMSO não encontrado'
      });
    }

    // Verificar se função existe
    const functionObj = await Function.findOne({
      where: { id: functionId, companyId: req.user.companyId }
    });

    if (!functionObj) {
      return res.status(404).json({
        success: false,
        message: 'Função não encontrada'
      });
    }

    const createdExams = [];

    for (const examData of exams) {
      const { examTypeId, periodicidade, obrigatorio, tiposASO, observacoes } = examData;

      // Verificar se o tipo de exame existe
      const examType = await ExamType.findByPk(examTypeId);
      if (!examType) {
        continue; // Pular exames inválidos
      }

      // Verificar se já existe este exame para esta função
      const existingExam = await PCMSOFunctionExam.findOne({
        where: { pcmsoId, functionId, examTypeId }
      });

      if (!existingExam) {
        const functionExam = await PCMSOFunctionExam.create({
          pcmsoId,
          functionId,
          examTypeId,
          periodicidade: periodicidade || 'anual',
          obrigatorio: obrigatorio || false,
          tiposASO: tiposASO || ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
          observacoes: observacoes || null,
          ativo: true
        });

        createdExams.push(functionExam);
      }
    }

    logger.info(`Exames adicionados à função ${functionObj.name} no PCMSO ${pcmso.identificador}`, {
      pcmsoId,
      functionId,
      examCount: createdExams.length,
      userId: req.user.id
    });

    res.status(201).json({
      success: true,
      data: createdExams,
      message: `${createdExams.length} exame(s) adicionado(s) à função com sucesso`
    });

  } catch (error) {
    logger.error('Erro ao adicionar exames à função:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * DEBUG: Verificar exames no banco de dados
 */
const debugPCMSOExams = async (req, res) => {
  try {
    const { id } = req.params;

    console.log('🔍 [DEBUG ENDPOINT] Verificando exames para PCMSO ID:', id);

    // Buscar exames por setor
    const sectorExams = await PCMSOSectorExam.findAll({
      where: { pcmsoId: id },
      include: [
        { model: ExamType, as: 'examType' },
        { model: Sector, as: 'sector' }
      ]
    });

    // Buscar exames por função
    const functionExams = await PCMSOFunctionExam.findAll({
      where: { pcmsoId: id },
      include: [
        { model: ExamType, as: 'examType' },
        { model: Function, as: 'function' }
      ]
    });

    console.log('🔍 [DEBUG ENDPOINT] Exames encontrados:', {
      sectorExamsCount: sectorExams.length,
      functionExamsCount: functionExams.length
    });

    res.json({
      success: true,
      data: {
        pcmsoId: id,
        sectorExams: sectorExams.map(exam => ({
          id: exam.id,
          sectorId: exam.sectorId,
          sectorName: exam.sector?.name,
          examTypeId: exam.examTypeId,
          examTypeName: exam.examType?.nome,
          periodicidade: exam.periodicidade,
          obrigatorio: exam.obrigatorio,
          tiposASO: exam.tiposASO,
          observacoes: exam.observacoes
        })),
        functionExams: functionExams.map(exam => ({
          id: exam.id,
          functionId: exam.functionId,
          functionName: exam.function?.name,
          examTypeId: exam.examTypeId,
          examTypeName: exam.examType?.nome,
          periodicidade: exam.periodicidade,
          obrigatorio: exam.obrigatorio,
          tiposASO: exam.tiposASO,
          observacoes: exam.observacoes
        }))
      }
    });

  } catch (error) {
    console.error('Erro no debug de exames:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor',
      error: error.message
    });
  }
};

module.exports = {
  createPCMSO,
  getPCMSOByPGR,
  getPCMSOById,
  getPCMSOsByCompany,
  getPCMSOsByUnit,
  updatePCMSO,
  deletePCMSO,
  downloadPCMSO,
  viewDocument,
  generateIdentifier,
  getPendingAlerts,
  addSectorExams,
  addFunctionExams,
  debugPCMSOExams
};
