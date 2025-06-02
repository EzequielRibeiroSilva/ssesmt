const { Equipment } = require('../models');
const { Op } = require('sequelize');

// Buscar todos os EPIs da empresa
const getAllEquipments = async (req, res) => {
  try {
    const equipments = await Equipment.findAll({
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

    const equipment = await Equipment.findByPk(id);

    if (!equipment) {
      return res.status(404).json({ 
        success: false, 
        message: 'EPI não encontrado' 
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

    // Verificar se já existe um EPI com o mesmo C.A.
    const existingEquipment = await Equipment.findOne({ 
      where: { ca } 
    });

    if (existingEquipment) {
      return res.status(400).json({ 
        success: false, 
        message: 'Já existe um EPI cadastrado com este C.A.' 
      });
    }

    const equipment = await Equipment.create({
      ca: ca.trim(),
      description: description.trim(),
      protectionType: protectionType.trim()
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

    const equipment = await Equipment.findByPk(id);

    if (!equipment) {
      return res.status(404).json({ 
        success: false, 
        message: 'EPI não encontrado' 
      });
    }

    // Verificar se já existe outro EPI com o mesmo C.A.
    const existingEquipment = await Equipment.findOne({ 
      where: { 
        ca,
        id: { [Op.ne]: id } // Excluir o próprio EPI da verificação
      } 
    });

    if (existingEquipment) {
      return res.status(400).json({ 
        success: false, 
        message: 'Já existe outro EPI cadastrado com este C.A.' 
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

    const equipment = await Equipment.findByPk(id);

    if (!equipment) {
      return res.status(404).json({ 
        success: false, 
        message: 'EPI não encontrado' 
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
    
    const whereClause = {};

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
