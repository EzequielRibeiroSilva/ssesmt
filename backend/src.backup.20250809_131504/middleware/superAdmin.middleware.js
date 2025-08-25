/**
 * Middleware para verificar se o usuário é Super Admin
 * Super Admins são identificados por emails específicos
 */

// Lista dos emails de Super Admin
const SUPER_ADMIN_EMAILS = [
  'eumandoadmin@ssesmt.com',
  'admincentral@ssesmt.com',
  'gestao.admin@ssesmt.com'
];

/**
 * Verificar se o usuário é Super Admin
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 */
const requireSuperAdmin = (req, res, next) => {
  try {
    // Verificar se o usuário está autenticado
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    // Verificar se o usuário é do tipo master
    if (req.user.type !== 'master') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas usuários master têm acesso.'
      });
    }

    // Verificar se o email está na lista de Super Admins
    if (!SUPER_ADMIN_EMAILS.includes(req.user.email)) {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas Super Admins têm acesso a esta funcionalidade.'
      });
    }

    // Log de auditoria
    console.log(`🔐 Super Admin access granted: ${req.user.email} - ${req.method} ${req.originalUrl}`);

    next();
  } catch (error) {
    console.error('❌ Erro no middleware Super Admin:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Verificar se o usuário é Super Admin (sem bloquear a requisição)
 * Adiciona a propriedade isSuperAdmin ao req.user
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware function
 */
const checkSuperAdmin = (req, res, next) => {
  try {
    // Adicionar propriedade isSuperAdmin ao usuário
    if (req.user && req.user.type === 'master' && SUPER_ADMIN_EMAILS.includes(req.user.email)) {
      req.user.isSuperAdmin = true;
    } else {
      req.user.isSuperAdmin = false;
    }

    next();
  } catch (error) {
    console.error('❌ Erro no middleware checkSuperAdmin:', error);
    req.user.isSuperAdmin = false;
    next();
  }
};

/**
 * Função utilitária para verificar se um email é Super Admin
 * @param {string} email - Email do usuário
 * @returns {boolean} - True se for Super Admin
 */
const isSuperAdmin = (email) => {
  return SUPER_ADMIN_EMAILS.includes(email);
};

module.exports = {
  requireSuperAdmin,
  checkSuperAdmin,
  isSuperAdmin,
  SUPER_ADMIN_EMAILS
};
