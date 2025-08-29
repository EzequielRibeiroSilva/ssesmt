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

    // Validar se PGR existe e buscar dados
    const pgr = await PGR.findByPk(pgrId, {
      include: [
        { model: Company, as: 'company' },
        { model: Unit, as: 'unit' }
      ]
    });

    if (!pgr) {
      return res.status(404).json({
        success: false,
        message: 'PGR não encontrado'
      });
    }

    // Verificar se já existe PCMSO para este PGR
    const existingPCMSO = await PCMSO.findOne({ where: { pgrId } });
    if (existingPCMSO) {
      return res.status(400).json({
        success: false,
        message: 'Já existe um PCMSO vinculado a este PGR'
      });
    }

    // Verificar se identificador já existe
    const existingIdentifier = await PCMSO.findOne({ where: { identificador } });
    if (existingIdentifier) {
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
      dataProximaRevisao,
      totalColaboradores: totalColaboradores || 0,
      periodicidadeExames: periodicidadeExames || 'anual'
    };

    // Adicionar arquivo se foi enviado
    if (req.file) {
      pcmsoData.documentoPath = req.file.path;
      pcmsoData.documentoNome = req.file.originalname;
    }

    // Criar PCMSO
    const pcmso = await PCMSO.create(pcmsoData);

    // Processar exames por setor se fornecidos
    if (examsPorSetor && Object.keys(examsPorSetor).length > 0) {
      for (const [sectorId, exams] of Object.entries(examsPorSetor)) {
        if (exams && exams.length > 0) {
          for (const exam of exams) {
            await PCMSOSectorExam.create({
              pcmsoId: pcmso.id,
              sectorId: sectorId,
              examTypeId: exam.examTypeId,
              periodicidade: exam.periodicidade || 'anual',
              obrigatorio: exam.obrigatorio || false,
              tiposASOAplicaveis: exam.tiposASO || ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
              observacoes: exam.observacoes || ''
            });
          }
        }
      }
    }

    // Processar exames por função se fornecidos
    if (examsPorFuncao && Object.keys(examsPorFuncao).length > 0) {
      for (const [functionId, exams] of Object.entries(examsPorFuncao)) {
        if (exams && exams.length > 0) {
          for (const exam of exams) {
            await PCMSOFunctionExam.create({
              pcmsoId: pcmso.id,
              functionId: functionId,
              examTypeId: exam.examTypeId,
              periodicidade: exam.periodicidade || 'anual',
              obrigatorio: exam.obrigatorio || false,
              tiposASOAplicaveis: exam.tiposASO || ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
              observacoes: exam.observacoes || ''
            });
          }
        }
      }
    }

    // Buscar PCMSO criado com associações
    const pcmsoCompleto = await PCMSO.findByPk(pcmso.id, {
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

    logger.info(`PCMSO criado: ${pcmso.identificador} para PGR: ${pgr.identificador}`);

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

    const pcmso = await PCMSO.findByPk(id, {
      include: [
        { model: PGR, as: 'pgr' },
        { model: Company, as: 'company' },
        { model: Unit, as: 'unit' }
      ]
    });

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

    // Buscar PCMSO atualizado com associações
    const pcmsoAtualizado = await PCMSO.findByPk(id, {
      include: [
        { model: PGR, as: 'pgr' },
        { model: Company, as: 'company' },
        { model: Unit, as: 'unit' }
      ]
    });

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
          tiposASOAplicaveis: tiposASO || ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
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
          tiposASOAplicaveis: tiposASO || ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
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

module.exports = {
  createPCMSO,
  getPCMSOByPGR,
  getPCMSOById,
  getPCMSOsByCompany,
  getPCMSOsByUnit,
  updatePCMSO,
  deletePCMSO,
  downloadPCMSO,
  generateIdentifier,
  getPendingAlerts,
  addSectorExams,
  addFunctionExams
};
