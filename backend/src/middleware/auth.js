const passport = require('passport');

// Middleware de autenticação seguro
exports.authenticate = (req, res, next) => {
  passport.authenticate('jwt', { session: false }, (err, user, info) => {
    if (err) {
      return next(err);
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    req.user = user;
    next();
  })(req, res, next);
};

exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    if (!roles.includes(req.user.type)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to access this resource'
      });
    }

    next();
  };
};

// Alias para compatibilidade
exports.authenticateToken = exports.authenticate;

// Middleware para verificar se é usuário master
exports.requireMasterUser = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized'
    });
  }

  if (req.user.type !== 'master') {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: Master user required'
    });
  }

  next();
};