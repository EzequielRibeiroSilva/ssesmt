const { ASO, ASOExam, Employee, Company, Unit, ExamType, PCMSO, PCMSOSectorExam, PCMSOFunctionExam, Function, Sector } = require('../models');
const { Op } = require('sequelize');
const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

/**
 * Criar novo ASO para um colaborador
 */
const createASO = async (req, res) => {
  try {
    const debugSST = process.env.DEBUG_SST === 'true';

    if (debugSST) {
      console.log(`🚀 [${req.id}] [ASO][CREATE] Iniciando criação de ASO`);
      console.log(`📥 [${req.id}] [ASO][CREATE] Dados recebidos:`, req.body);
      console.log(`📁 [${req.id}] [ASO][CREATE] Arquivo recebido:`, req.file);
    } else {
      console.log('🚀 [ASO CONTROLLER] Iniciando criação de ASO');
      console.log('📥 [ASO CONTROLLER] Dados recebidos:', req.body);
      console.log('📁 [ASO CONTROLLER] Arquivo recebido:', req.file);
    }

    const {
      employeeId,
      tipoASO,
      dataRealizacao,
      dataValidade,
      medicoResponsavel,
      crmMedico,
      clinicaLocal,
      resultadoGeral,
      restricoesMedicas,
      observacoesMedicas,
      proximoExame,
      exams: examsRaw // Array de exames realizados (pode vir como string JSON)
    } = req.body;

    // Parse dos exames se vier como string JSON
    let exams = [];
    if (examsRaw) {
      try {
        exams = typeof examsRaw === 'string' ? JSON.parse(examsRaw) : examsRaw;
        console.log('📋 [ASO CONTROLLER] Exames parseados:', exams);
      } catch (error) {
        console.error('❌ [ASO CONTROLLER] Erro ao fazer parse dos exames:', error);
        exams = [];
      }
    }

    // Tratar campos de data vazios
    const proximoExameFormatted = proximoExame && proximoExame.trim() !== '' ? proximoExame : null;
    const dataValidadeFormatted = dataValidade && dataValidade.trim() !== '' ? dataValidade : null;

    // Validações básicas
    if (!employeeId || !tipoASO || !dataRealizacao || !medicoResponsavel || !crmMedico || !resultadoGeral) {
      return res.status(400).json({
        success: false,
        message: 'Campos obrigatórios: employeeId, tipoASO, dataRealizacao, medicoResponsavel, crmMedico, resultadoGeral'
      });
    }

    // Buscar dados do colaborador
    const employee = await Employee.findByPk(employeeId, {
      include: [
        { model: Company },
        { model: Unit, as: 'unit' },
        { model: Function, as: 'function' },
        { model: Sector, as: 'sector' }
      ]
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Colaborador não encontrado'
      });
    }

    console.log('👤 [ASO CONTROLLER] Colaborador encontrado:', {
      id: employee.id,
      name: employee.name,
      CompanyId: employee.CompanyId,
      UnitId: employee.UnitId
    });

    // Gerar identificador único
    const nextIdentifier = await generateNextIdentifier(employee.CompanyId);

    // Processar arquivo se enviado
    let documentoPath = null;
    let documentoNome = null;
    let documentoTamanho = null;

    if (req.file) {
      documentoPath = req.file.path;
      documentoNome = req.file.originalname;
      documentoTamanho = req.file.size;
    }

    // Criar ASO
    const newASO = await ASO.create({
      identificador: nextIdentifier,
      employeeId,
      companyId: employee.CompanyId,
      unitId: employee.UnitId,
      tipoASO,
      dataRealizacao,
      dataValidade: dataValidadeFormatted,
      medicoResponsavel,
      crmMedico,
      clinicaLocal,
      resultadoGeral,
      restricoesMedicas,
      observacoesMedicas,
      proximoExame: proximoExameFormatted,
      documentoPath,
      documentoNome,
      documentoTamanho,
      createdBy: req.user?.id
    });

    // Criar exames se fornecidos
    if (exams && Array.isArray(exams) && exams.length > 0) {
      console.log('📋 [ASO CONTROLLER] Criando exames para ASO:', newASO.id);
      console.log('📋 [ASO CONTROLLER] Exames a serem criados:', exams);

      const examPromises = exams.map(exam => {
        return ASOExam.create({
          asoId: newASO.id,
          examTypeId: exam.examTypeId,
          resultado: exam.resultado || 'normal', // Valor padrão
          valorReferencia: exam.valorReferencia || null,
          observacoes: exam.observacoes || null,
          dataRealizacao: exam.dataRealizacao || dataRealizacao,
          laboratorio: exam.laboratorio || null,
          metodologia: exam.metodologia || null,
          interpretacao: exam.interpretacao || null,
          recomendacoes: exam.recomendacoes || null,
          obrigatorio: exam.obrigatorio !== false,
          motivoNaoRealizacao: exam.motivoNaoRealizacao || null
        });
      });

      const createdExams = await Promise.all(examPromises);
      console.log('✅ [ASO CONTROLLER] Exames criados:', createdExams.length);
    } else {
      console.log('⚠️ [ASO CONTROLLER] Nenhum exame fornecido ou array inválido');
    }

    // Buscar ASO criado com relacionamentos
    const createdASO = await ASO.findByPk(newASO.id, {
      include: [
        {
          model: Employee,
          as: 'employee',
          include: [
            { model: Function, as: 'function' },
            { model: Sector, as: 'sector' }
          ]
        },
        { model: Company, as: 'company' },
        { model: Unit, as: 'unit' },
        {
          model: ASOExam,
          as: 'exams',
          include: [{ model: ExamType, as: 'examType' }]
        }
      ]
    });

    console.log('✅ [ASO CONTROLLER] ASO criado com sucesso:', createdASO.identificador);

    res.status(201).json({
      success: true,
      message: 'ASO criado com sucesso',
      data: createdASO
    });

  } catch (error) {
    console.error('❌ [ASO CONTROLLER] Erro ao criar ASO:', error);
    logger.error('Erro ao criar ASO', { error: error.message, stack: error.stack });

    // Remover arquivo se houve erro
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('Erro ao remover arquivo:', unlinkError);
      }
    }

    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor ao criar ASO',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Buscar ASOs de um colaborador
 */
const getASOsByEmployee = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { page = 1, limit = 10, tipoASO, status, dataInicio, dataFim } = req.query;

    // Construir filtros
    const where = { employeeId };

    if (tipoASO) {
      where.tipoASO = tipoASO;
    }

    if (status) {
      where.status = status;
    }

    if (dataInicio || dataFim) {
      where.dataRealizacao = {};
      if (dataInicio) {
        where.dataRealizacao[Op.gte] = new Date(dataInicio);
      }
      if (dataFim) {
        where.dataRealizacao[Op.lte] = new Date(dataFim);
      }
    }

    // Buscar ASOs com paginação
    const offset = (page - 1) * limit;
    const { count, rows: asos } = await ASO.findAndCountAll({
      where,
      include: [
        {
          model: Employee,
          as: 'employee',
          include: [
            { model: Function, as: 'function' },
            { model: Sector, as: 'sector' }
          ]
        },
        { model: Company, as: 'company' },
        { model: Unit, as: 'unit' },
        {
          model: ASOExam,
          as: 'exams',
          include: [{ model: ExamType, as: 'examType' }]
        }
      ],
      order: [['dataRealizacao', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      success: true,
      data: {
        asos,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(count / limit)
        }
      }
    });

  } catch (error) {
    console.error('❌ [ASO CONTROLLER] Erro ao buscar ASOs:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar ASOs',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Gerar próximo identificador
 */
const generateNextIdentifier = async (companyId) => {
  const currentYear = new Date().getFullYear();
  const prefix = `ASO-${currentYear}`;

  // Buscar último ASO da empresa no ano atual
  const lastASO = await ASO.findOne({
    where: {
      companyId,
      identificador: {
        [Op.like]: `${prefix}%`
      }
    },
    order: [['identificador', 'DESC']]
  });

  let nextNumber = 1;
  if (lastASO) {
    const lastNumber = parseInt(lastASO.identificador.split('-')[2]);
    nextNumber = lastNumber + 1;
  }

  return `${prefix}-${nextNumber.toString().padStart(3, '0')}`;
};

/**
 * Buscar próximo identificador (endpoint)
 */
const getNextIdentifier = async (req, res) => {
  try {
    const companyId = req.user?.companyId;
    if (!companyId) {
      return res.status(400).json({
        success: false,
        message: 'Company ID não encontrado'
      });
    }

    const nextIdentifier = await generateNextIdentifier(companyId);

    res.json({
      success: true,
      data: { identificador: nextIdentifier }
    });

  } catch (error) {
    console.error('❌ [ASO CONTROLLER] Erro ao gerar identificador:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao gerar identificador',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Buscar ASO por ID
 */
const getASOById = async (req, res) => {
  try {
    const { id } = req.params;

    const aso = await ASO.findByPk(id, {
      include: [
        {
          model: Employee,
          as: 'employee',
          include: [
            { model: Function, as: 'function' },
            { model: Sector, as: 'sector' }
          ]
        },
        { model: Company, as: 'company' },
        { model: Unit, as: 'unit' },
        {
          model: ASOExam,
          as: 'exams',
          include: [{ model: ExamType, as: 'examType' }]
        }
      ]
    });

    if (!aso) {
      return res.status(404).json({
        success: false,
        message: 'ASO não encontrado'
      });
    }

    res.json({
      success: true,
      data: aso
    });

  } catch (error) {
    console.error('❌ [ASO CONTROLLER] Erro ao buscar ASO:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar ASO',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Buscar exames previstos do PCMSO para um colaborador
 */
const getExamsFromPCMSO = async (req, res) => {
  try {
    const { employeeId } = req.params;

    // Buscar colaborador com função e setor
    const employee = await Employee.findByPk(employeeId, {
      include: [
        { model: Function, as: 'function' },
        { model: Sector, as: 'sector' },
        { model: Unit, as: 'unit' }
      ]
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Colaborador não encontrado'
      });
    }

    // Buscar PCMSO ativo da unidade
    const pcmso = await PCMSO.findOne({
      where: {
        unitId: employee.UnitId,
        status: 'ativo'
      },
      order: [['createdAt', 'DESC']]
    });

    if (!pcmso) {
      return res.json({
        success: true,
        data: {
          exams: [],
          message: 'Nenhum PCMSO ativo encontrado para esta unidade'
        }
      });
    }

    // Buscar exames por função
    let functionExams = [];
    if (employee.functionId) {
      functionExams = await PCMSOFunctionExam.findAll({
        where: {
          pcmsoId: pcmso.id,
          functionId: employee.functionId
        },
        include: [{ model: ExamType, as: 'examType' }]
      });
    }

    // Buscar exames por setor
    let sectorExams = [];
    if (employee.sectorId) {
      sectorExams = await PCMSOSectorExam.findAll({
        where: {
          pcmsoId: pcmso.id,
          sectorId: employee.sectorId
        },
        include: [{ model: ExamType, as: 'examType' }]
      });
    }

    // Combinar e remover duplicatas
    const allExams = [...functionExams, ...sectorExams];
    const uniqueExams = allExams.filter((exam, index, self) =>
      index === self.findIndex(e => e.examTypeId === exam.examTypeId)
    );

    res.json({
      success: true,
      data: {
        exams: uniqueExams,
        pcmso: {
          id: pcmso.id,
          identificador: pcmso.identificador
        },
        employee: {
          id: employee.id,
          name: employee.name,
          function: employee.function?.name,
          sector: employee.sector?.name
        }
      }
    });

  } catch (error) {
    console.error('❌ [ASO CONTROLLER] Erro ao buscar exames do PCMSO:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar exames do PCMSO',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Download do documento ASO
 */
const downloadASO = async (req, res) => {
  try {
    const { id } = req.params;

    const aso = await ASO.findByPk(id);

    if (!aso) {
      return res.status(404).json({
        success: false,
        message: 'ASO não encontrado'
      });
    }

    if (!aso.documentoPath || !fs.existsSync(aso.documentoPath)) {
      return res.status(404).json({
        success: false,
        message: 'Documento não encontrado'
      });
    }

    res.download(aso.documentoPath, aso.documentoNome || 'aso.pdf');

  } catch (error) {
    console.error('❌ [ASO CONTROLLER] Erro ao fazer download:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao fazer download do documento',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  createASO,
  getASOsByEmployee,
  getASOById,
  getExamsFromPCMSO,
  downloadASO,
  getNextIdentifier
};
