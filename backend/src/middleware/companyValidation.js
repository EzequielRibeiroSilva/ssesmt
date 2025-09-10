const { Company } = require('../models');

/**
 * Middleware para validar se o usuário tem acesso à empresa
 * Adiciona a empresa do usuário ao req.userCompany
 */
const validateUserCompany = async (req, res, next) => {
  try {
    console.log('🔍 [DEBUG] validateUserCompany - req.user:', req.user?.id, 'companyId:', req.user?.companyId);

    if (!req.user || !req.user.id) {
      console.error('❌ [ERROR] Usuário não encontrado no request');
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    // Se o token JWT já contém companyId, usar diretamente
    if (req.user.companyId) {
      const company = await Company.findByPk(req.user.companyId);

      if (!company) {
        console.error('❌ [ERROR] Empresa não encontrada pelo ID:', req.user.companyId);
        return res.status(404).json({
          success: false,
          message: 'Empresa não encontrada'
        });
      }

      req.userCompany = company;
      console.log('✅ [SUCCESS] validateUserCompany - empresa encontrada pelo token:', company.id);
      return next();
    }

    // Fallback: Buscar empresa do usuário autenticado pela relação UserId
    const company = await Company.findOne({
      where: { UserId: req.user.id }
    });

    console.log('🔍 [DEBUG] validateUserCompany - company found by UserId:', company?.id);

    if (!company) {
      console.error('❌ [ERROR] Empresa não encontrada para usuário:', req.user.id);
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Adicionar empresa ao request para uso nos controllers
    req.userCompany = company;
    console.log('✅ [SUCCESS] validateUserCompany - empresa adicionada ao request:', company.id);
    next();
  } catch (error) {
    console.error('❌ [ERROR] Erro na validação de empresa:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno na validação de empresa'
    });
  }
};

/**
 * Middleware para validar se o companyId da query/body pertence ao usuário
 * Usado quando o frontend envia companyId explicitamente
 */
const validateCompanyAccess = async (req, res, next) => {
  try {
    // Buscar empresa do usuário
    const userCompany = await Company.findOne({
      where: { UserId: req.user.id }
    });

    if (!userCompany) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada para este usuário'
      });
    }

    // Extrair companyId da query ou body
    const requestedCompanyId = req.query.companyId || req.body.companyId;

    // Se companyId foi fornecido, validar se pertence ao usuário
    if (requestedCompanyId && requestedCompanyId !== userCompany.id) {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Você não tem permissão para acessar dados desta empresa.'
      });
    }

    // Forçar uso da empresa do usuário (segurança adicional)
    req.query.companyId = userCompany.id;
    req.body.companyId = userCompany.id;
    req.userCompany = userCompany;

    next();
  } catch (error) {
    console.error('Erro na validação de acesso à empresa:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno na validação de acesso'
    });
  }
};

/**
 * Middleware para validar ownership de recursos
 * Verifica se um recurso (PGR, Employee, etc.) pertence à empresa do usuário
 */
const validateResourceOwnership = (Model, resourceIdParam = 'id', companyField = 'companyId') => {
  return async (req, res, next) => {
    try {
      const resourceId = req.params[resourceIdParam];
      
      if (!resourceId) {
        return res.status(400).json({
          success: false,
          message: 'ID do recurso é obrigatório'
        });
      }

      // Buscar empresa do usuário
      const userCompany = await Company.findOne({
        where: { UserId: req.user.id }
      });

      if (!userCompany) {
        return res.status(404).json({
          success: false,
          message: 'Empresa não encontrada para este usuário'
        });
      }

      // Buscar recurso
      const resource = await Model.findByPk(resourceId);
      
      if (!resource) {
        return res.status(404).json({
          success: false,
          message: 'Recurso não encontrado'
        });
      }

      // Validar ownership
      if (resource[companyField] !== userCompany.id) {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado. Você não tem permissão para acessar este recurso.'
        });
      }

      // Adicionar dados ao request
      req.userCompany = userCompany;
      req.resource = resource;

      next();
    } catch (error) {
      console.error('Erro na validação de ownership:', error);
      return res.status(500).json({
        success: false,
        message: 'Erro interno na validação de ownership'
      });
    }
  };
};

module.exports = {
  validateUserCompany,
  validateCompanyAccess,
  validateResourceOwnership
};
