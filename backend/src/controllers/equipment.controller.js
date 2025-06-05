const { Equipment, Company } = require('../models');
const { Op } = require('sequelize');

// Buscar todos os EPIs da empresa
const getAllEquipments = async (req, res) => {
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

    // FILTRAR APENAS EPIs DA EMPRESA DO USUÁRIO
    const equipments = await Equipment.findAll({
      where: { CompanyId: company.id },
      order: [['createdAt', 'DESC']]
    });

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

    await equipment.update({
      ca: ca.trim(),
      description: description.trim(),
      protectionType: protectionType.trim()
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

    await equipment.destroy();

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
