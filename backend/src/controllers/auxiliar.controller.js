const { User, AuxiliarUnitAccess, Unit, Company } = require('../models');
const { canManageAuxiliares, getAuxiliarAllowedUnits } = require('../middleware/auxiliarAuth');
const AuditService = require('../services/auditService');

/**
 * Criar novo auxiliar
 * Apenas usuários 'common' podem criar auxiliares
 */
exports.createAuxiliar = async (req, res, next) => {
  try {
    const { email, password, name, phone, unitIds } = req.body;

    // Verificar se o usuário pode gerenciar auxiliares
    if (!canManageAuxiliares(req.user.type)) {
      return res.status(403).json({
        success: false,
        message: 'Apenas técnicos podem criar auxiliares'
      });
    }

    // Verificar se email já existe
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email já está em uso'
      });
    }

    // Buscar empresa do usuário comum
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada'
      });
    }

    // Validar unidades fornecidas
    if (!unitIds || unitIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Pelo menos uma unidade deve ser selecionada'
      });
    }

    // Verificar se todas as unidades pertencem à empresa do usuário
    const validUnits = await Unit.findAll({
      where: {
        id: unitIds,
        CompanyId: company.id
      }
    });

    if (validUnits.length !== unitIds.length) {
      return res.status(400).json({
        success: false,
        message: 'Uma ou mais unidades são inválidas'
      });
    }

    // Criar auxiliar
    const auxiliar = await User.create({
      email,
      password,
      name,
      phone,
      type: 'auxiliar',
      createdBy: req.user.id,
      isActive: true,
      status: 'ativo'
    });

    // Criar acessos às unidades
    const unitAccesses = await Promise.all(
      unitIds.map(unitId =>
        AuxiliarUnitAccess.create({
          auxiliarId: auxiliar.id,
          unitId,
          createdBy: req.user.id
        })
      )
    );

    // Buscar auxiliar criado com informações completas
    const auxiliarWithUnits = await User.findByPk(auxiliar.id, {
      attributes: ['id', 'email', 'name', 'phone', 'type', 'isActive', 'createdAt'],
      include: [
        {
          model: AuxiliarUnitAccess,
          as: 'unitAccesses',
          include: [
            {
              model: Unit,
              as: 'unit',
              attributes: ['id', 'name', 'isMainUnit']
            }
          ]
        }
      ]
    });

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'EMPLOYEE_CREATE',
      resourceType: 'USER',
      resourceId: auxiliarWithUnits.id,
      resourceName: auxiliarWithUnits.name,
      description: `Auxiliar criado com acesso às unidades: ${unitIds.join(', ')}`,
      newValues: {
        email: auxiliarWithUnits.email,
        name: auxiliarWithUnits.name,
        phone: auxiliarWithUnits.phone,
        unitIds: unitIds
      },
      req
    });

    return res.status(201).json({
      success: true,
      message: 'Auxiliar criado com sucesso',
      data: auxiliarWithUnits
    });

  } catch (error) {
    console.error('Erro ao criar auxiliar:', error);
    next(error);
  }
};

/**
 * Listar auxiliares criados pelo usuário comum
 */
exports.getAuxiliares = async (req, res, next) => {
  try {
    // Verificar se o usuário pode gerenciar auxiliares
    if (!canManageAuxiliares(req.user.type)) {
      return res.status(403).json({
        success: false,
        message: 'Apenas técnicos podem visualizar auxiliares'
      });
    }

    const auxiliares = await User.findAll({
      where: {
        type: 'auxiliar',
        createdBy: req.user.id
      },
      attributes: ['id', 'email', 'name', 'phone', 'isActive', 'createdAt'],
      include: [
        {
          model: AuxiliarUnitAccess,
          as: 'unitAccesses',
          include: [
            {
              model: Unit,
              as: 'unit',
              attributes: ['id', 'name', 'isMainUnit']
            }
          ]
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    return res.status(200).json({
      success: true,
      count: auxiliares.length,
      data: auxiliares
    });

  } catch (error) {
    console.error('Erro ao buscar auxiliares:', error);
    next(error);
  }
};

/**
 * Buscar auxiliar por ID
 */
exports.getAuxiliarById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Verificar se o usuário pode gerenciar auxiliares
    if (!canManageAuxiliares(req.user.type)) {
      return res.status(403).json({
        success: false,
        message: 'Apenas técnicos podem visualizar auxiliares'
      });
    }

    const auxiliar = await User.findOne({
      where: {
        id,
        type: 'auxiliar',
        createdBy: req.user.id
      },
      attributes: ['id', 'email', 'name', 'phone', 'isActive', 'createdAt'],
      include: [
        {
          model: AuxiliarUnitAccess,
          as: 'unitAccesses',
          include: [
            {
              model: Unit,
              as: 'unit',
              attributes: ['id', 'name', 'isMainUnit']
            }
          ]
        }
      ]
    });

    if (!auxiliar) {
      return res.status(404).json({
        success: false,
        message: 'Auxiliar não encontrado'
      });
    }

    return res.status(200).json({
      success: true,
      data: auxiliar
    });

  } catch (error) {
    console.error('Erro ao buscar auxiliar:', error);
    next(error);
  }
};

/**
 * Atualizar unidades do auxiliar
 */
exports.updateAuxiliarUnits = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { unitIds } = req.body;

    // Verificar se o usuário pode gerenciar auxiliares
    if (!canManageAuxiliares(req.user.type)) {
      return res.status(403).json({
        success: false,
        message: 'Apenas técnicos podem editar auxiliares'
      });
    }

    // Verificar se auxiliar existe e pertence ao usuário
    const auxiliar = await User.findOne({
      where: {
        id,
        type: 'auxiliar',
        createdBy: req.user.id
      }
    });

    if (!auxiliar) {
      return res.status(404).json({
        success: false,
        message: 'Auxiliar não encontrado'
      });
    }

    // Buscar empresa do usuário
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    // Validar unidades
    if (!unitIds || unitIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Pelo menos uma unidade deve ser selecionada'
      });
    }

    const validUnits = await Unit.findAll({
      where: {
        id: unitIds,
        CompanyId: company.id
      }
    });

    if (validUnits.length !== unitIds.length) {
      return res.status(400).json({
        success: false,
        message: 'Uma ou mais unidades são inválidas'
      });
    }

    // Remover acessos existentes
    await AuxiliarUnitAccess.destroy({
      where: { auxiliarId: id }
    });

    // Criar novos acessos
    await Promise.all(
      unitIds.map(unitId =>
        AuxiliarUnitAccess.create({
          auxiliarId: id,
          unitId,
          createdBy: req.user.id
        })
      )
    );

    // Buscar auxiliar atualizado
    const updatedAuxiliar = await User.findByPk(id, {
      attributes: ['id', 'email', 'name', 'phone', 'isActive', 'createdAt'],
      include: [
        {
          model: AuxiliarUnitAccess,
          as: 'unitAccesses',
          include: [
            {
              model: Unit,
              as: 'unit',
              attributes: ['id', 'name', 'isMainUnit']
            }
          ]
        }
      ]
    });

    // Log de auditoria
    await AuditService.logAuxiliarUnitsUpdate(req.user, updatedAuxiliar, unitIds, req);

    return res.status(200).json({
      success: true,
      message: 'Unidades do auxiliar atualizadas com sucesso',
      data: updatedAuxiliar
    });

  } catch (error) {
    console.error('Erro ao atualizar unidades do auxiliar:', error);
    next(error);
  }
};

/**
 * Ativar/Desativar auxiliar
 */
exports.toggleAuxiliarStatus = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Verificar se o usuário pode gerenciar auxiliares
    if (!canManageAuxiliares(req.user.type)) {
      return res.status(403).json({
        success: false,
        message: 'Apenas técnicos podem alterar status de auxiliares'
      });
    }

    // Verificar se auxiliar existe e pertence ao usuário
    const auxiliar = await User.findOne({
      where: {
        id,
        type: 'auxiliar',
        createdBy: req.user.id
      }
    });

    if (!auxiliar) {
      return res.status(404).json({
        success: false,
        message: 'Auxiliar não encontrado'
      });
    }

    // Alternar status
    const newStatus = !auxiliar.isActive;
    await auxiliar.update({ isActive: newStatus });

    // Log de auditoria
    await AuditService.log({
      user: req.user,
      action: 'USER_STATUS_UPDATE',
      resourceType: 'USER',
      resourceId: auxiliar.id,
      resourceName: auxiliar.name || auxiliar.email,
      description: `Auxiliar "${auxiliar.name || auxiliar.email}" foi ${newStatus ? 'ativado' : 'desativado'}`,
      oldValues: { isActive: auxiliar.isActive },
      newValues: { isActive: newStatus },
      req
    });

    return res.status(200).json({
      success: true,
      message: `Auxiliar ${newStatus ? 'ativado' : 'desativado'} com sucesso`,
      data: {
        id: auxiliar.id,
        email: auxiliar.email,
        isActive: newStatus
      }
    });

  } catch (error) {
    console.error('Erro ao alterar status do auxiliar:', error);
    next(error);
  }
};

/**
 * Obter unidades permitidas para o auxiliar logado
 * Usado pelo próprio auxiliar para saber suas unidades
 */
exports.getMyUnits = async (req, res, next) => {
  try {
    // Verificar se é auxiliar
    if (req.user.type !== 'auxiliar') {
      return res.status(403).json({
        success: false,
        message: 'Apenas auxiliares podem acessar esta funcionalidade'
      });
    }

    const allowedUnits = await getAuxiliarAllowedUnits(req.user.id);

    return res.status(200).json({
      success: true,
      count: allowedUnits.length,
      data: allowedUnits
    });

  } catch (error) {
    console.error('Erro ao buscar unidades do auxiliar:', error);
    next(error);
  }
};

/**
 * Obter permissões do auxiliar logado
 */
exports.getMyPermissions = async (req, res, next) => {
  try {
    // Verificar se é auxiliar
    if (req.user.type !== 'auxiliar') {
      return res.status(403).json({
        success: false,
        message: 'Apenas auxiliares podem acessar esta funcionalidade'
      });
    }

    const permissions = {
      canViewEmployees: true,
      canEditEmployees: false,
      canRegisterEpiDelivery: true,
      canRegisterEpiReturn: true,
      canGenerateEpiForm: true,
      canViewReports: false,
      canManageUsers: false,
      canManageUnits: false,
      canAccessAnalytics: false
    };

    const allowedUnits = await getAuxiliarAllowedUnits(req.user.id);

    return res.status(200).json({
      success: true,
      data: {
        user: {
          id: req.user.id,
          email: req.user.email,
          name: req.user.name,
          type: req.user.type,
          isActive: req.user.isActive
        },
        permissions,
        allowedUnits
      }
    });

  } catch (error) {
    console.error('Erro ao buscar permissões do auxiliar:', error);
    next(error);
  }
};
