const passport = require('passport');

// Middleware customizado para debug
exports.authenticate = (req, res, next) => {
  console.log('=== AUTHENTICATION MIDDLEWARE ===');
  console.log('URL:', req.url);
  console.log('Method:', req.method);
  console.log('Authorization header:', req.headers.authorization);

  passport.authenticate('jwt', { session: false }, (err, user, info) => {
    console.log('Passport result:');
    console.log('- Error:', err);
    console.log('- User:', user ? `${user.email} (${user.type})` : 'null');
    console.log('- Info:', info);

    if (err) {
      console.log('❌ Authentication error:', err);
      return next(err);
    }

    if (!user) {
      console.log('❌ Authentication failed - no user');
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    console.log('✅ Authentication successful');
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