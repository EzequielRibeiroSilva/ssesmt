const { Sector, Employee, Company } = require('../models');
const AuditService = require('../services/auditService');
const { Op } = require('sequelize');

/**
 * Listar todos os setores da empresa do usuário
 */
exports.getAllSectors = async (req, res, next) => {
  try {
    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Buscar setores da empresa
    const sectors = await Sector.findAll({
      where: { 
        companyId: company.id,
        isActive: true
      },
      include: [
        {
          model: Employee,
          as: 'employees',
          attributes: ['id', 'name'],
          required: false
        }
      ],
      order: [['name', 'ASC']]
    });

    // Adicionar contagem de colaboradores para cada setor
    const sectorsWithCounts = sectors.map(sector => ({
      ...sector.toJSON(),
      employeeCount: sector.employees?.length || 0
    }));

    res.json({
      success: true,
      count: sectorsWithCounts.length,
      data: sectorsWithCounts
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Obter um setor específico
 */
exports.getSectorById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Buscar setor
    const sector = await Sector.findOne({
      where: { 
        id,
        companyId: company.id
      },
      include: [
        {
          model: Employee,
          as: 'employees',
          attributes: ['id', 'name', 'matricula']
        }
      ]
    });

    if (!sector) {
      return res.status(404).json({
        success: false,
        message: 'Setor não encontrado'
      });
    }

    res.json({
      success: true,
      data: sector
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Criar novo setor
 */
exports.createSector = async (req, res, next) => {
  try {
    const { name, description } = req.body;

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Verificar se já existe setor com este nome na empresa
    const existingSector = await Sector.findOne({
      where: {
        name,
        companyId: company.id
      }
    });

    if (existingSector) {
      return res.status(400).json({
        success: false,
        message: 'Já existe um setor com este nome nesta empresa'
      });
    }

    // Criar setor
    const newSector = await Sector.create({
      name,
      description,
      companyId: company.id
    });

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'SECTOR_CREATE',
      resourceType: 'SECTOR',
      resourceId: newSector.id,
      resourceName: newSector.name,
      description: `Setor "${newSector.name}" criado`,
      newValues: { name, description },
      req
    });

    res.status(201).json({
      success: true,
      message: 'Setor criado com sucesso',
      data: newSector
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Atualizar setor
 */
exports.updateSector = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, isActive } = req.body;

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Buscar setor
    const sector = await Sector.findOne({
      where: { 
        id,
        companyId: company.id
      }
    });

    if (!sector) {
      return res.status(404).json({
        success: false,
        message: 'Setor não encontrado'
      });
    }

    // Verificar se novo nome já existe (se nome foi alterado)
    if (name && name !== sector.name) {
      const existingSector = await Sector.findOne({
        where: {
          name,
          companyId: company.id,
          id: { [Op.ne]: id }
        }
      });

      if (existingSector) {
        return res.status(400).json({
          success: false,
          message: 'Já existe um setor com este nome nesta empresa'
        });
      }
    }

    // Capturar dados originais para auditoria
    const originalData = sector.toJSON();

    // Atualizar setor
    const updatedData = {};
    if (name !== undefined) updatedData.name = name;
    if (description !== undefined) updatedData.description = description;
    if (isActive !== undefined) updatedData.isActive = isActive;

    await sector.update(updatedData);

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'SECTOR_UPDATE',
      resourceType: 'SECTOR',
      resourceId: sector.id,
      resourceName: sector.name,
      description: `Setor "${sector.name}" atualizado`,
      oldValues: originalData,
      newValues: updatedData,
      req
    });

    res.json({
      success: true,
      message: 'Setor atualizado com sucesso',
      data: sector
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Excluir setor
 */
exports.deleteSector = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Buscar setor
    const sector = await Sector.findOne({
      where: { 
        id,
        companyId: company.id
      }
    });

    if (!sector) {
      return res.status(404).json({
        success: false,
        message: 'Setor não encontrado'
      });
    }

    // Verificar se há colaboradores vinculados
    const employeeCount = await Employee.count({
      where: { sectorId: id }
    });

    if (employeeCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Não é possível excluir este setor pois há ${employeeCount} colaborador(es) vinculado(s). Remova os vínculos primeiro.`
      });
    }

    // Capturar dados para auditoria
    const originalData = sector.toJSON();

    // Excluir setor
    await sector.destroy();

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'SECTOR_DELETE',
      resourceType: 'SECTOR',
      resourceId: id,
      resourceName: originalData.name,
      description: `Setor "${originalData.name}" excluído`,
      oldValues: originalData,
      req
    });

    res.json({
      success: true,
      message: 'Setor excluído com sucesso'
    });

  } catch (error) {
    next(error);
  }
};
