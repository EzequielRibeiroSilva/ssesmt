const jwt = require('jsonwebtoken');
const { User, Company } = require('../models');
const AuditService = require('../services/auditService');

// Generate tokens
const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, type: user.type },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN }
  );

  return { accessToken, refreshToken };
};

// Login controller
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ 
      where: { email },
      include: [{ model: Company }]
    });

    // Check if user exists
    if (!user) {
      // Log tentativa de login com email inexistente
      await AuditService.logLogin(
        { id: 'unknown', email: email, companyId: null },
        req,
        false,
        'Email não encontrado'
      );
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check if user is active
    if (user.status !== 'ativo') {
      // Log tentativa de login com conta inativa
      await AuditService.logLogin(user, req, false, 'Conta inativa');
      return res.status(401).json({
        success: false,
        message: 'User account is inactive'
      });
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      // Log tentativa de login com senha incorreta
      await AuditService.logLogin(user, req, false, 'Senha incorreta');
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user);

    // Log login bem-sucedido
    await AuditService.logLogin(user, req, true);

    // Return user data and tokens
    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        type: user.type,
        status: user.status,
        accountType: user.accountType,
        unitLimit: user.unitLimit,
        name: user.name,
        phone: user.phone,
        address: user.address,
        avatar: user.avatar,
        company: user.Company ? {
          id: user.Company.id,
          name: user.Company.name,
          cnpj: user.Company.cnpj
        } : null
      },
      accessToken,
      refreshToken
    });
  } catch (error) {
    next(error);
  }
};

// Refresh token controller
exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token is required'
      });
    }

    // Verify refresh token
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
    
    // Find user
    const user = await User.findByPk(decoded.id);
    
    if (!user || user.status !== 'ativo') {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired refresh token'
      });
    }

    // Generate new tokens
    const tokens = generateTokens(user);

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        type: user.type,
        status: user.status,
        accountType: user.accountType,
        unitLimit: user.unitLimit,
        name: user.name,
        phone: user.phone,
        address: user.address,
        avatar: user.avatar
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken
    });
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired refresh token'
      });
    }
    next(error);
  }
};

// Logout controller
exports.logout = async (req, res) => {
  try {
    // Log logout se usuário estiver autenticado
    if (req.user) {
      await AuditService.logLogout(req.user, req);
    }

    // Client-side should remove tokens
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    // Não quebrar logout se auditoria falhar
    console.error('Erro ao registrar logout:', error);
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });
  }
};