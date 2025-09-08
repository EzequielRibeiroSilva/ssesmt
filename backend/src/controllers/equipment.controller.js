const { Equipment, Company } = require('../models');
const { Op } = require('sequelize');
const AuditService = require('../services/auditService');

// Buscar todos os EPIs da empresa
const getAllEquipments = async (req, res) => {
  try {
    let equipments;

    // Check authorization based on user type
    if (req.user.type === 'auxiliar') {
      // Para auxiliares, buscar EPIs das empresas das unidades permitidas
      if (!req.allowedCompanyIds || req.allowedCompanyIds.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Auxiliar não possui acesso a nenhuma unidade'
        });
      }

      equipments = await Equipment.findAll({
        where: { CompanyId: req.allowedCompanyIds },
        order: [['createdAt', 'DESC']]
      });
    } else {
      // Para usuários comuns, buscar empresa do usuário logado
      const company = await Company.findOne({
        where: { UserId: req.user.id }
      });

      if (!company) {
        return res.status(404).json({
          success: false,
          message: 'Empresa não encontrada para este usuário'
        });
      }

      // FILTRAR APENAS EPIs DA EMPRESA DO USUÁRIO
      equipments = await Equipment.findAll({
        where: { CompanyId: company.id },
        order: [['createdAt', 'DESC']]
      });
    }

    res.json(equipments);
  } catch (error) {
    console.error('Erro ao buscar EPIs:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

// Buscar EPI por ID
const getEquipmentById = async (req, res) => {
  try {
    const { id } = req.params;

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

    // FILTRAR APENAS EPIs DA EMPRESA DO USUÁRIO
    const equipment = await Equipment.findOne({
      where: {
        id: id,
        CompanyId: company.id
      }
    });

    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: 'EPI não encontrado ou não autorizado'
      });
    }

    res.json(equipment);
  } catch (error) {
    console.error('Erro ao buscar EPI:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

// Criar novo EPI
const createEquipment = async (req, res) => {
  try {
    console.log('=== CREATE EQUIPMENT REQUEST ===');
    console.log('User:', req.user);
    console.log('Body:', req.body);
    console.log('Headers:', req.headers.authorization);

    const { ca, description, protectionType } = req.body;

    // Validações
    if (!ca || !description || !protectionType) {
      console.log('❌ Validação falhou - campos obrigatórios');
      return res.status(400).json({
        success: false,
        message: 'C.A., descrição e tipo de proteção são obrigatórios'
      });
    }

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

    // VERIFICAR C.A. DUPLICADO APENAS NA EMPRESA DO USUÁRIO
    const existingEquipment = await Equipment.findOne({
      where: {
        ca: ca.trim(),
        CompanyId: company.id
      }
    });

    if (existingEquipment) {
      return res.status(400).json({
        success: false,
        message: 'Já existe um EPI cadastrado com este C.A. na sua empresa'
      });
    }

    // CRIAR EPI ASSOCIADO À EMPRESA DO USUÁRIO
    const equipment = await Equipment.create({
      ca: ca.trim(),
      description: description.trim(),
      protectionType: protectionType.trim(),
      CompanyId: company.id
    });

    // Log auditoria - criação de equipamento
    await AuditService.log({
      user: req.user,
      action: 'EQUIPMENT_CREATE',
      resourceType: 'EQUIPMENT',
      resourceId: equipment.id,
      resourceName: `${equipment.ca} - ${equipment.description}`,
      description: `Equipamento "${equipment.ca} - ${equipment.description}" foi criado`,
      newValues: equipment.toJSON(),
      req
    });

    res.status(201).json({
      success: true,
      message: 'EPI cadastrado com sucesso',
      data: equipment
    });
  } catch (error) {
    console.error('Erro ao criar EPI:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro interno do servidor' 
    });
  }
};

// Atualizar EPI
const updateEquipment = async (req, res) => {
  try {
    const { id } = req.params;
    const { ca, description, protectionType } = req.body;

    // Validações
    if (!ca || !description || !protectionType) {
      return res.status(400).json({
        success: false,
        message: 'C.A., descrição e tipo de proteção são obrigatórios'
      });
    }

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

    // VERIFICAR SE O EPI PERTENCE À EMPRESA DO USUÁRIO
    const equipment = await Equipment.findOne({
      where: {
        id: id,
        CompanyId: company.id
      }
    });

    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: 'EPI não encontrado ou não autorizado'
      });
    }

    // VERIFICAR C.A. DUPLICADO APENAS NA EMPRESA DO USUÁRIO
    const existingEquipment = await Equipment.findOne({
      where: {
        ca: ca.trim(),
        CompanyId: company.id,
        id: { [Op.ne]: id } // Excluir o próprio EPI da verificação
      }
    });

    if (existingEquipment) {
      return res.status(400).json({
        success: false,
        message: 'Já existe outro EPI cadastrado com este C.A. na sua empresa'
      });
    }

    // Capturar dados originais para auditoria
    const originalData = equipment.toJSON();

    await equipment.update({
      ca: ca.trim(),
      description: description.trim(),
      protectionType: protectionType.trim()
    });

    // Dados atualizados
    const updatedData = {
      ca: ca.trim(),
      description: description.trim(),
      protectionType: protectionType.trim()
    };

    // Log auditoria - atualização de equipamento
    await AuditService.log({
      user: req.user,
      action: 'EQUIPMENT_UPDATE',
      resourceType: 'EQUIPMENT',
      resourceId: equipment.id,
      resourceName: `${equipment.ca} - ${equipment.description}`,
      description: `Equipamento "${equipment.ca} - ${equipment.description}" foi atualizado`,
      oldValues: originalData,
      newValues: updatedData,
      req
    });

    res.json({
      success: true,
      message: 'EPI atualizado com sucesso',
      data: equipment
    });
  } catch (error) {
    console.error('Erro ao atualizar EPI:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro interno do servidor' 
    });
  }
};

// Excluir EPI
const deleteEquipment = async (req, res) => {
  try {
    const { id } = req.params;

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

    // VERIFICAR SE O EPI PERTENCE À EMPRESA DO USUÁRIO
    const equipment = await Equipment.findOne({
      where: {
        id: id,
        CompanyId: company.id
      }
    });

    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: 'EPI não encontrado ou não autorizado'
      });
    }

    // TODO: Verificar se o EPI está sendo usado em alguma entrega
    // antes de permitir a exclusão

    // Capturar dados para auditoria antes da exclusão
    const equipmentData = equipment.toJSON();

    await equipment.destroy();

    // Log auditoria - exclusão de equipamento
    await AuditService.log({
      user: req.user,
      action: 'EQUIPMENT_DELETE',
      resourceType: 'EQUIPMENT',
      resourceId: equipmentData.id,
      resourceName: `${equipmentData.ca} - ${equipmentData.description}`,
      description: `Equipamento "${equipmentData.ca} - ${equipmentData.description}" foi excluído`,
      oldValues: equipmentData,
      req
    });

    res.json({
      success: true,
      message: 'EPI excluído com sucesso'
    });
  } catch (error) {
    console.error('Erro ao excluir EPI:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro interno do servidor' 
    });
  }
};

// Buscar EPIs com filtros
const searchEquipments = async (req, res) => {
  try {
    const { ca, description, protectionType } = req.query;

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

    // FILTRAR APENAS EPIs DA EMPRESA DO USUÁRIO
    const whereClause = { CompanyId: company.id };

    if (ca) {
      whereClause.ca = { [Op.iLike]: `%${ca}%` };
    }

    if (description) {
      whereClause.description = { [Op.iLike]: `%${description}%` };
    }

    if (protectionType) {
      whereClause.protectionType = { [Op.iLike]: `%${protectionType}%` };
    }

    const equipments = await Equipment.findAll({
      where: whereClause,
      order: [['createdAt', 'DESC']]
    });

    res.json(equipments);
  } catch (error) {
    console.error('Erro ao buscar EPIs com filtros:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

module.exports = {
  getAllEquipments,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  searchEquipments
};
