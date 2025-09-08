const { User, AuxiliarUnitAccess, Unit } = require('../models');

/**
 * Middleware para autorizar ações de auxiliares
 * Verifica se o usuário auxiliar pode acessar a rota específica
 */
const authorizeAuxiliar = (allowedActions = []) => {
  return async (req, res, next) => {
    try {
      // Se não for auxiliar, prosseguir normalmente
      if (req.user.type !== 'auxiliar') {
        return next();
      }

      // Verificar se o auxiliar está ativo
      if (!req.user.isActive) {
        return res.status(403).json({
          success: false,
          message: 'Conta de auxiliar desativada. Entre em contato com o responsável.'
        });
      }

      // Lista de ações permitidas para auxiliares
      const auxiliarAllowedActions = [
        'view_employees',
        'view_epi_history',
        'view_equipment',
        'register_epi_delivery',
        'register_epi_return',
        'generate_epi_form'
      ];

      // Se ações específicas foram definidas, verificar se estão na lista permitida
      if (allowedActions.length > 0) {
        const hasPermission = allowedActions.every(action => 
          auxiliarAllowedActions.includes(action)
        );

        if (!hasPermission) {
          return res.status(403).json({
            success: false,
            message: 'Ação não permitida para auxiliares'
          });
        }
      }

      // Verificar rotas específicas que auxiliares NÃO podem acessar
      const forbiddenRoutes = [
        '/api/users',
        '/api/companies',
        '/api/units',
        '/api/analytics',
        '/api/reports',
        '/api/backup',
        '/api/audit',
        '/api/functions'
      ];

      const isForbiddenRoute = forbiddenRoutes.some(route => 
        req.path.startsWith(route)
      );

      if (isForbiddenRoute) {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado. Auxiliares não têm permissão para acessar esta funcionalidade.'
        });
      }

      next();
    } catch (error) {
      console.error('Erro no middleware de autorização de auxiliar:', error);
      return res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  };
};

/**
 * Middleware para filtrar dados por unidades permitidas ao auxiliar
 * Adiciona as unidades permitidas ao objeto req para uso nos controllers
 */
const filterByAuxiliarUnits = async (req, res, next) => {
  try {
    // Se não for auxiliar, prosseguir normalmente
    if (req.user.type !== 'auxiliar') {
      return next();
    }

    // Buscar unidades permitidas para o auxiliar
    const allowedUnits = await AuxiliarUnitAccess.findAll({
      where: { auxiliarId: req.user.id },
      include: [
        {
          model: Unit,
          as: 'unit',
          attributes: ['id', 'name', 'CompanyId']
        }
      ]
    });

    if (allowedUnits.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'Auxiliar não possui acesso a nenhuma unidade. Entre em contato com o responsável.'
      });
    }

    // Adicionar unidades permitidas ao request
    req.allowedUnits = allowedUnits.map(access => access.unit);
    req.allowedUnitIds = allowedUnits.map(access => access.unitId);

    // Extrair IDs das empresas das unidades permitidas
    const companyIds = [...new Set(allowedUnits.map(access => access.unit.CompanyId))];
    req.allowedCompanyIds = companyIds;

    next();
  } catch (error) {
    console.error('Erro no middleware de filtro por unidades:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Middleware para validar se auxiliar pode acessar unidade específica
 * Usado quando a rota contém um unitId específico
 */
const validateAuxiliarUnitAccess = async (req, res, next) => {
  try {
    // Se não for auxiliar, prosseguir normalmente
    if (req.user.type !== 'auxiliar') {
      return next();
    }

    // Extrair unitId dos parâmetros, query ou body
    const unitId = req.params.unitId || req.query.unitId || req.body.unitId;

    if (unitId) {
      // Verificar se o auxiliar tem acesso a esta unidade específica
      const hasAccess = await AuxiliarUnitAccess.findOne({
        where: {
          auxiliarId: req.user.id,
          unitId: unitId
        }
      });

      if (!hasAccess) {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado. Você não tem permissão para acessar esta unidade.'
        });
      }
    }

    next();
  } catch (error) {
    console.error('Erro na validação de acesso à unidade:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Middleware para bloquear ações de edição para auxiliares
 * Usado em rotas que auxiliares podem visualizar mas não editar
 */
const restrictAuxiliarEditing = (req, res, next) => {
  // Se não for auxiliar, prosseguir normalmente
  if (req.user.type !== 'auxiliar') {
    return next();
  }

  // Bloquear métodos de edição
  const editingMethods = ['PUT', 'PATCH', 'DELETE'];
  
  if (editingMethods.includes(req.method)) {
    return res.status(403).json({
      success: false,
      message: 'Auxiliares não têm permissão para editar dados. Apenas visualização e registro de EPIs são permitidos.'
    });
  }

  next();
};

/**
 * Função utilitária para verificar se usuário pode gerenciar auxiliares
 * Apenas usuários 'common' podem criar/gerenciar auxiliares
 */
const canManageAuxiliares = (userType) => {
  return userType === 'common';
};

/**
 * Função utilitária para obter unidades permitidas de um auxiliar
 */
const getAuxiliarAllowedUnits = async (auxiliarId) => {
  try {
    const allowedUnits = await AuxiliarUnitAccess.findAll({
      where: { auxiliarId },
      include: [
        {
          model: Unit,
          as: 'unit',
          attributes: ['id', 'name', 'CompanyId', 'isMainUnit']
        }
      ]
    });

    return allowedUnits.map(access => access.unit);
  } catch (error) {
    console.error('Erro ao buscar unidades permitidas:', error);
    return [];
  }
};

module.exports = {
  authorizeAuxiliar,
  filterByAuxiliarUnits,
  validateAuxiliarUnitAccess,
  restrictAuxiliarEditing,
  canManageAuxiliares,
  getAuxiliarAllowedUnits
};
