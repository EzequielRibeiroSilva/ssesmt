const { Unit, Company, Employee, User } = require('../models');
const AuditService = require('../services/auditService');

// Listar todas as unidades da empresa do usuário
exports.getAllUnits = async (req, res, next) => {
  try {
    // Encontrar a empresa associada ao usuário atual
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    // Se o usuário não tem company ainda (usuário novo), retornar lista vazia
    if (!company) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
        message: 'New user - no company created yet'
      });
    }

    // Buscar todas as unidades desta empresa
    const units = await Unit.findAll({
      where: { CompanyId: company.id },
      attributes: [
        'id', 'name', 'cnpj', 'address', 'phone', 'email', 'status',
        'isMainUnit', 'CompanyId', 'createdAt', 'updatedAt'  // 🔧 INCLUIR CompanyId
      ],
      include: [
        {
          model: Employee,
          as: 'employees',
          attributes: ['id', 'name', 'status'],
          required: false // LEFT JOIN para incluir unidades sem colaboradores
        }
      ],
      order: [['isMainUnit', 'DESC'], ['name', 'ASC']]
    });

    return res.status(200).json({
      success: true,
      count: units.length,
      data: units
    });
  } catch (error) {
    next(error);
  }
};

// Buscar unidade por ID
exports.getUnitById = async (req, res, next) => {
  try {
    const unit = await Unit.findByPk(req.params.id, {
      include: [
        { 
          model: Company, 
          as: 'company',
          attributes: ['id', 'name', 'cnpj']
        },
        {
          model: Employee,
          as: 'employees',
          attributes: ['id', 'name', 'matricula', 'status']
        }
      ]
    });

    if (!unit) {
      return res.status(404).json({
        success: false,
        message: 'Unit not found'
      });
    }

    // Verificar se o usuário tem autorização para ver esta unidade
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || unit.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this unit'
      });
    }

    return res.status(200).json({
      success: true,
      data: unit
    });
  } catch (error) {
    next(error);
  }
};

// Criar nova unidade
exports.createUnit = async (req, res, next) => {
  try {
    const { name, cnpj, address, phone, email, isMainUnit } = req.body;

    // Encontrar o usuário com informações de conta
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Encontrar a empresa do usuário
    let company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    // Se o usuário não tem company ainda, criar uma automaticamente
    if (!company) {
      company = await Company.create({
        name: name, // Usar o nome da unidade como nome da empresa inicialmente
        cnpj: cnpj,
        address: address || '',
        phone: phone || '',
        email: email || user.email,
        status: 'ativo',
        UserId: req.user.id
      });
    }

    // Verificar limite de unidades
    const currentUnitsCount = await Unit.count({
      where: { CompanyId: company.id }
    });

    if (currentUnitsCount >= user.unitLimit) {
      return res.status(400).json({
        success: false,
        message: `Unit limit reached. Your account allows up to ${user.unitLimit} units. Current: ${currentUnitsCount}`,
        data: {
          currentUnits: currentUnitsCount,
          maxUnits: user.unitLimit,
          accountType: user.accountType
        }
      });
    }

    // Verificar se CNPJ já existe
    const existingUnit = await Unit.findOne({ where: { cnpj } });
    if (existingUnit) {
      return res.status(400).json({
        success: false,
        message: 'Unit with this CNPJ already exists'
      });
    }

    // Se for unidade principal, desmarcar outras unidades principais da mesma empresa
    if (isMainUnit) {
      await Unit.update(
        { isMainUnit: false },
        { where: { CompanyId: company.id } }
      );
    }

    // Criar nova unidade
    const newUnit = await Unit.create({
      name,
      cnpj,
      address,
      phone,
      email,
      isMainUnit: isMainUnit || false,
      CompanyId: company.id
    });

    // Log auditoria - criação de unidade
    await AuditService.log({
      user: req.user,
      action: 'UNIT_CREATE',
      resourceType: 'UNIT',
      resourceId: newUnit.id,
      resourceName: `${newUnit.name} (${newUnit.cnpj})`,
      description: `Unidade "${newUnit.name}" foi criada com CNPJ ${newUnit.cnpj}`,
      newValues: newUnit.toJSON(),
      req
    });

    return res.status(201).json({
      success: true,
      data: newUnit
    });
  } catch (error) {
    next(error);
  }
};

// Atualizar unidade
exports.updateUnit = async (req, res, next) => {
  try {
    const { name, cnpj, address, phone, email, status, isMainUnit } = req.body;
    const unitId = req.params.id;

    // Encontrar a unidade
    const unit = await Unit.findByPk(unitId);
    
    if (!unit) {
      return res.status(404).json({
        success: false,
        message: 'Unit not found'
      });
    }

    // Verificar autorização
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || unit.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this unit'
      });
    }

    // Verificar se CNPJ já existe (se estiver sendo alterado)
    if (cnpj && cnpj !== unit.cnpj) {
      const existingUnit = await Unit.findOne({ where: { cnpj } });
      if (existingUnit) {
        return res.status(400).json({
          success: false,
          message: 'Unit with this CNPJ already exists'
        });
      }
    }

    // Se for para tornar unidade principal, desmarcar outras
    if (isMainUnit && !unit.isMainUnit) {
      await Unit.update(
        { isMainUnit: false },
        { where: { CompanyId: company.id } }
      );
    }

    // Capturar dados originais para auditoria
    const originalData = unit.toJSON();

    // Atualizar unidade
    const updateData = {};
    if (name) updateData.name = name;
    if (cnpj) updateData.cnpj = cnpj;
    if (address !== undefined) updateData.address = address;
    if (phone !== undefined) updateData.phone = phone;
    if (email !== undefined) updateData.email = email;
    if (status) updateData.status = status;
    if (isMainUnit !== undefined) updateData.isMainUnit = isMainUnit;

    await unit.update(updateData);

    // Log auditoria - atualização de unidade
    await AuditService.log({
      user: req.user,
      action: 'UNIT_UPDATE',
      resourceType: 'UNIT',
      resourceId: unit.id,
      resourceName: `${unit.name} (${unit.cnpj})`,
      description: `Unidade "${unit.name}" foi atualizada`,
      oldValues: originalData,
      newValues: updateData,
      req
    });

    return res.status(200).json({
      success: true,
      data: unit
    });
  } catch (error) {
    next(error);
  }
};

// Obter informações de limite e estatísticas do usuário
exports.getUserLimitInfo = async (req, res, next) => {
  try {
    // Encontrar o usuário com informações de conta
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    // Se o usuário não tem company ainda (usuário novo), retornar dados padrão
    if (!company) {
      return res.status(200).json({
        success: true,
        data: {
          currentUnits: 0,
          maxUnits: user.unitLimit,
          canCreateMore: true,
          accountType: user.accountType,
          totalEmployees: 0,
          company: null,
          isNewUser: true
        }
      });
    }

    // Contar unidades atuais
    const currentUnitsCount = await Unit.count({
      where: { CompanyId: company.id }
    });

    // Contar colaboradores totais
    const totalEmployees = await Employee.count({
      include: [
        {
          model: Unit,
          as: 'unit',
          where: { CompanyId: company.id },
          required: true
        }
      ]
    });

    return res.status(200).json({
      success: true,
      data: {
        currentUnits: currentUnitsCount,
        maxUnits: user.unitLimit,
        canCreateMore: currentUnitsCount < user.unitLimit,
        accountType: user.accountType,
        totalEmployees,
        company: {
          id: company.id,
          name: company.name,
          cnpj: company.cnpj
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// Deletar unidade
exports.deleteUnit = async (req, res, next) => {
  try {
    const unitId = req.params.id;

    // Encontrar a unidade
    const unit = await Unit.findByPk(unitId, {
      include: [
        {
          model: Employee,
          as: 'employees'
        }
      ]
    });

    if (!unit) {
      return res.status(404).json({
        success: false,
        message: 'Unit not found'
      });
    }

    // Verificar autorização
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company || unit.CompanyId !== company.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this unit'
      });
    }

    // Verificar se a unidade tem colaboradores
    if (unit.employees && unit.employees.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete unit with employees. Please transfer employees to another unit first.'
      });
    }

    // NOTE: Removed restriction about deleting the last unit
    // Users can now delete all units if needed since no default unit is created

    // Capturar dados para auditoria antes da exclusão
    const unitData = unit.toJSON();

    // Deletar unidade
    await unit.destroy();

    // Log auditoria - exclusão de unidade
    await AuditService.log({
      user: req.user,
      action: 'UNIT_DELETE',
      resourceType: 'UNIT',
      resourceId: unitData.id,
      resourceName: `${unitData.name} (${unitData.cnpj})`,
      description: `Unidade "${unitData.name}" foi excluída`,
      oldValues: unitData,
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Unit deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
