const { ExamType, Company } = require('../models');
const { Op } = require('sequelize');
const logger = require('../utils/logger');

/**
 * Listar tipos de exames (padrão + customizados da empresa)
 */
const getExamTypes = async (req, res) => {
  try {
    const { companyId } = req.user;

    const examTypes = await ExamType.findAll({
      where: {
        [Op.and]: [
          { ativo: true },
          {
            [Op.or]: [
              { customizado: false }, // Exames padrão do sistema
              { companyId: companyId } // Exames customizados da empresa
            ]
          }
        ]
      },
      include: [
        {
          model: Company,
          as: 'company',
          attributes: ['id', 'name'],
          required: false
        }
      ],
      order: [
        ['customizado', 'ASC'], // Padrão primeiro
        ['categoria', 'ASC'],
        ['nome', 'ASC']
      ]
    });

    res.json({
      success: true,
      data: examTypes
    });

  } catch (error) {
    logger.error('Erro ao buscar tipos de exames:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Criar novo tipo de exame customizado
 */
const createExamType = async (req, res) => {
  try {
    const debugSST = process.env.DEBUG_SST === 'true';

    if (debugSST) {
      console.log(`🔍 [${req.id}] [EXAM-TYPE][CREATE] Payload recebido:`, req.body);
    } else {
      console.log('🔍 [EXAM TYPE CONTROLLER] Payload recebido:', req.body);
    }

    const { companyId } = req.user;
    const {
      nome,
      descricao,
      categoria,
      obrigatorio,
      periodicidadePadrao,
      tiposASOAplicaveis
    } = req.body;

    // Validação de campos obrigatórios
    if (!nome || !nome.trim()) {
      if (debugSST) {
        console.log(`❌ [${req.id}] [EXAM-TYPE][CREATE] Nome do exame é obrigatório`);
      }
      return res.status(400).json({
        success: false,
        message: 'Nome do exame é obrigatório'
      });
    }

    // 🔍 Validação de empresa - usuários master podem criar tipos padrão
    const isMaster = req.user.type === 'master';

    if (!companyId && !isMaster) {
      if (debugSST) {
        console.log(`❌ [${req.id}] [EXAM-TYPE][CREATE] ID da empresa é obrigatório para usuários não-master`);
      }
      return res.status(400).json({
        success: false,
        message: 'ID da empresa é obrigatório'
      });
    }

    // Verificar se já existe um exame com o mesmo nome na empresa/padrão
    const whereCondition = {
      nome: nome.trim()
    };

    if (companyId) {
      whereCondition.companyId = companyId;
    } else {
      // Para tipos padrão (master), verificar se não existe um padrão com mesmo nome
      whereCondition.companyId = null;
    }

    const existingExam = await ExamType.findOne({
      where: whereCondition
    });

    if (existingExam) {
      if (debugSST) {
        console.log(`⚠️ [${req.id}] [EXAM-TYPE][CREATE] Exame já existe: ${existingExam.nome} (ID: ${existingExam.id})`);
      }
      return res.status(409).json({
        success: false,
        message: 'Já existe um exame com este nome na sua empresa',
        examTypeId: existingExam.id,
        existingExam: {
          id: existingExam.id,
          nome: existingExam.nome
        }
      });
    }

    const examType = await ExamType.create({
      nome: nome.trim(),
      descricao: descricao?.trim(),
      categoria,
      obrigatorio: obrigatorio || false,
      periodicidadePadrao: periodicidadePadrao || 'anual',
      tiposASOAplicaveis: tiposASOAplicaveis || ['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional'],
      ativo: true,
      customizado: companyId ? true : false, // Tipos padrão não são customizados
      companyId: companyId || null
    });

    // Buscar o exame criado com as associações
    const createdExam = await ExamType.findByPk(examType.id, {
      include: [
        {
          model: Company,
          as: 'company',
          attributes: ['id', 'name']
        }
      ]
    });

    if (debugSST) {
      console.log(`✅ [${req.id}] [EXAM-TYPE][CREATE] Exame criado com sucesso: ${examType.nome} (ID: ${examType.id})`);
    } else {
      logger.info(`Tipo de exame customizado criado: ${examType.nome}`, {
        examTypeId: examType.id,
        companyId: companyId,
        userId: req.user.id
      });
    }

    res.status(201).json({
      success: true,
      data: createdExam,
      message: 'Tipo de exame criado com sucesso'
    });

  } catch (error) {
    if (process.env.DEBUG_SST === 'true') {
      console.log(`❌ [${req.id}] [EXAM-TYPE][CREATE] Erro:`, error.message);
    } else {
      logger.error('Erro ao criar tipo de exame:', error);
    }

    // Nunca retornar 500 para validação/duplicidade
    const isValidationError = error.name === 'SequelizeValidationError' ||
                             error.name === 'SequelizeUniqueConstraintError';
    const statusCode = isValidationError ? 400 : 500;

    res.status(statusCode).json({
      success: false,
      message: isValidationError ? 'Dados inválidos' : 'Erro interno do servidor'
    });
  }
};

/**
 * Atualizar tipo de exame customizado
 */
const updateExamType = async (req, res) => {
  try {
    const { id } = req.params;
    const { companyId } = req.user;
    const {
      nome,
      descricao,
      categoria,
      obrigatorio,
      periodicidadePadrao,
      tiposASOAplicaveis,
      ativo
    } = req.body;

    const examType = await ExamType.findOne({
      where: {
        id: id,
        companyId: companyId,
        customizado: true // Só permite editar exames customizados
      }
    });

    if (!examType) {
      return res.status(404).json({
        success: false,
        message: 'Tipo de exame não encontrado ou não pode ser editado'
      });
    }

    // Verificar se o novo nome já existe (exceto o próprio registro)
    if (nome && nome.trim() !== examType.nome) {
      const existingExam = await ExamType.findOne({
        where: {
          nome: nome.trim(),
          companyId: companyId,
          id: { [Op.ne]: id }
        }
      });

      if (existingExam) {
        return res.status(400).json({
          success: false,
          message: 'Já existe um exame com este nome na sua empresa'
        });
      }
    }

    await examType.update({
      nome: nome?.trim() || examType.nome,
      descricao: descricao?.trim() || examType.descricao,
      categoria: categoria || examType.categoria,
      obrigatorio: obrigatorio !== undefined ? obrigatorio : examType.obrigatorio,
      periodicidadePadrao: periodicidadePadrao || examType.periodicidadePadrao,
      tiposASOAplicaveis: tiposASOAplicaveis || examType.tiposASOAplicaveis,
      ativo: ativo !== undefined ? ativo : examType.ativo
    });

    // Buscar o exame atualizado com as associações
    const updatedExam = await ExamType.findByPk(examType.id, {
      include: [
        {
          model: Company,
          as: 'company',
          attributes: ['id', 'name']
        }
      ]
    });

    logger.info(`Tipo de exame atualizado: ${examType.nome}`, {
      examTypeId: examType.id,
      companyId: companyId,
      userId: req.user.id
    });

    res.json({
      success: true,
      data: updatedExam,
      message: 'Tipo de exame atualizado com sucesso'
    });

  } catch (error) {
    logger.error('Erro ao atualizar tipo de exame:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Desativar tipo de exame customizado
 */
const deleteExamType = async (req, res) => {
  try {
    const { id } = req.params;
    const { companyId } = req.user;

    const examType = await ExamType.findOne({
      where: {
        id: id,
        companyId: companyId,
        customizado: true // Só permite desativar exames customizados
      }
    });

    if (!examType) {
      return res.status(404).json({
        success: false,
        message: 'Tipo de exame não encontrado ou não pode ser removido'
      });
    }

    // Desativar ao invés de deletar para manter integridade referencial
    await examType.update({ ativo: false });

    logger.info(`Tipo de exame desativado: ${examType.nome}`, {
      examTypeId: examType.id,
      companyId: companyId,
      userId: req.user.id
    });

    res.json({
      success: true,
      message: 'Tipo de exame desativado com sucesso'
    });

  } catch (error) {
    logger.error('Erro ao desativar tipo de exame:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

module.exports = {
  getExamTypes,
  createExamType,
  updateExamType,
  deleteExamType
};
