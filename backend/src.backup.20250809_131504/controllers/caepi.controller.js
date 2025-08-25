const caepiService = require('../services/caepiService');
const caepiUpdateJob = require('../jobs/caepiUpdateJob');
const { Equipment, Company } = require('../models');
const logger = require('../utils/logger');

/**
 * Busca um certificado por número do CA
 */
const searchCertificate = async (req, res) => {
  try {
    const { ca } = req.params;

    if (!ca) {
      return res.status(400).json({
        success: false,
        message: 'Número do C.A. é obrigatório'
      });
    }

    logger.info(`Buscando certificado C.A.: ${ca}`);

    const certificate = await caepiService.findCertificateByCA(ca);

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: 'Certificado não encontrado na base de dados oficial',
        data: null
      });
    }

    // Verificar status do certificado
    const validation = await caepiService.validateCA(ca);

    res.json({
      success: true,
      message: 'Certificado encontrado',
      data: {
        certificate: certificate.toJSON(),
        validation: validation
      }
    });

  } catch (error) {
    logger.error('Erro ao buscar certificado:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Valida um certificado por número do CA
 */
const validateCertificate = async (req, res) => {
  try {
    const { ca } = req.params;

    if (!ca) {
      return res.status(400).json({
        success: false,
        message: 'Número do C.A. é obrigatório'
      });
    }

    logger.info(`Validando certificado C.A.: ${ca}`);

    const validation = await caepiService.validateCA(ca);

    res.json({
      success: true,
      message: 'Validação concluída',
      data: validation
    });

  } catch (error) {
    logger.error('Erro ao validar certificado:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Valida todos os EPIs cadastrados da empresa
 */
const validateCompanyEquipments = async (req, res) => {
  try {
    // SEGURANÇA: Buscar empresa do usuário logado
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Buscar todos os EPIs da empresa
    const equipments = await Equipment.findAll({
      where: { CompanyId: company.id }
    });

    if (equipments.length === 0) {
      return res.json({
        success: true,
        message: 'Nenhum EPI cadastrado para validar',
        data: {
          total: 0,
          valid: 0,
          invalid: 0,
          results: []
        }
      });
    }

    logger.info(`Validando ${equipments.length} EPIs da empresa ${company.name}`);

    // Validar cada EPI
    const results = [];
    let validCount = 0;
    let invalidCount = 0;

    for (const equipment of equipments) {
      try {
        const validation = await caepiService.validateCA(equipment.ca);
        
        const result = {
          equipmentId: equipment.id,
          ca: equipment.ca,
          description: equipment.description,
          validation: validation
        };

        if (validation.valid) {
          validCount++;
        } else {
          invalidCount++;
        }

        results.push(result);
      } catch (error) {
        logger.warn(`Erro ao validar EPI ${equipment.ca}:`, error);
        results.push({
          equipmentId: equipment.id,
          ca: equipment.ca,
          description: equipment.description,
          validation: {
            valid: false,
            status: 'ERROR',
            message: 'Erro na validação'
          }
        });
        invalidCount++;
      }
    }

    res.json({
      success: true,
      message: 'Validação dos EPIs concluída',
      data: {
        total: equipments.length,
        valid: validCount,
        invalid: invalidCount,
        results: results
      }
    });

  } catch (error) {
    logger.error('Erro ao validar EPIs da empresa:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Força atualização manual dos dados CAEPI
 */
const forceUpdate = async (req, res) => {
  try {
    // Verificar se usuário tem permissão (apenas admins)
    if (req.user.accountType !== 'admin' && req.user.accountType !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores podem forçar atualização.'
      });
    }

    logger.info(`Usuário ${req.user.email} iniciou atualização manual dos dados CAEPI`);

    // Executar atualização
    await caepiUpdateJob.forceUpdate();

    res.json({
      success: true,
      message: 'Atualização dos dados CAEPI iniciada com sucesso'
    });

  } catch (error) {
    logger.error('Erro ao forçar atualização CAEPI:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao iniciar atualização dos dados CAEPI'
    });
  }
};

/**
 * Retorna status do sistema CAEPI
 */
const getStatus = async (req, res) => {
  try {
    const jobStatus = caepiUpdateJob.getStatus();
    
    // Contar registros na base
    const { CaepiCertificado } = require('../models');
    const totalRecords = await CaepiCertificado.count();
    
    // Contar registros válidos
    const validRecords = await CaepiCertificado.count({
      where: {
        situacao: 'VÁLIDO',
        validade: {
          [require('sequelize').Op.gte]: new Date()
        }
      }
    });

    res.json({
      success: true,
      message: 'Status do sistema CAEPI',
      data: {
        job: jobStatus,
        database: {
          totalRecords,
          validRecords,
          expiredRecords: totalRecords - validRecords
        }
      }
    });

  } catch (error) {
    logger.error('Erro ao obter status CAEPI:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Busca certificados com filtros
 */
const searchCertificates = async (req, res) => {
  try {
    const { 
      ca, 
      descricao, 
      fabricante, 
      situacao, 
      page = 1, 
      limit = 10 
    } = req.query;

    const { CaepiCertificado } = require('../models');
    const { Op } = require('sequelize');

    // Construir filtros
    const where = {};
    
    if (ca) {
      where.numero_ca = { [Op.iLike]: `%${ca}%` };
    }
    
    if (descricao) {
      where.descricao = { [Op.iLike]: `%${descricao}%` };
    }
    
    if (fabricante) {
      where.fabricante = { [Op.iLike]: `%${fabricante}%` };
    }
    
    if (situacao) {
      where.situacao = { [Op.iLike]: `%${situacao}%` };
    }

    // Paginação
    const offset = (page - 1) * limit;

    const { count, rows } = await CaepiCertificado.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['numero_ca', 'ASC']]
    });

    res.json({
      success: true,
      message: 'Busca concluída',
      data: {
        certificates: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(count / limit)
        }
      }
    });

  } catch (error) {
    logger.error('Erro ao buscar certificados:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

module.exports = {
  searchCertificate,
  validateCertificate,
  validateCompanyEquipments,
  forceUpdate,
  getStatus,
  searchCertificates
};
