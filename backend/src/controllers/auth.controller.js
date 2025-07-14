const jwt = require('jsonwebtoken');
const { User, Company } = require('../models');
const AuditService = require('../services/auditService');

// Função para verificar token com múltiplas chaves (transição suave)
const verifyTokenWithMultipleKeys = (token) => {
  const keys = [
    process.env.JWT_SECRET,
    process.env.JWT_SECRET_PREVIOUS
  ].filter(Boolean); // Remove valores undefined/null

  for (const key of keys) {
    try {
      const decoded = jwt.verify(token, key);
      return decoded;
    } catch (error) {
      // Continua tentando com a próxima chave
      continue;
    }
  }

  // Se chegou aqui, nenhuma chave funcionou
  throw new Error('Token inválido com todas as chaves disponíveis');
};

// Generate tokens
const generateTokens = (user) => {
  // CORREÇÃO CRÍTICA: Incluir companyId no payload do JWT
  const payload = {
    id: user.id,
    email: user.email,
    type: user.type,
    companyId: user.Company?.id || null, // Incluir companyId se existir
    unitId: user.unitId || null // Incluir unitId se existir
  };

  console.log('🔑 Gerando token com payload:', payload);

  const accessToken = jwt.sign(
    payload,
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

    // Configurar cookies seguros
    const isProduction = process.env.NODE_ENV === 'production';
    const cookieOptions = {
      httpOnly: true,
      secure: isProduction, // HTTPS apenas em produção
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000 // 24 horas
    };

    const refreshCookieOptions = {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 dias
    };

    // Definir cookies seguros
    res.cookie('accessToken', accessToken, cookieOptions);
    res.cookie('refreshToken', refreshToken, refreshCookieOptions);

    // Return user data (sem tokens no JSON)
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
      // Manter tokens no JSON temporariamente para compatibilidade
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
    // Tentar obter refresh token do cookie primeiro, depois do body
    const refreshToken = req.cookies.refreshToken || req.body.refreshToken;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token is required'
      });
    }

    // Verify refresh token com múltiplas chaves
    let decoded;
    try {
      decoded = verifyTokenWithMultipleKeys(refreshToken);
    } catch (error) {
      console.log('🔑 Refresh token inválido com todas as chaves disponíveis:', error.message);
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired refresh token - key rotation detected'
      });
    }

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

    // Configurar cookies seguros para novos tokens
    const isProduction = process.env.NODE_ENV === 'production';
    const cookieOptions = {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000 // 24 horas
    };

    const refreshCookieOptions = {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 dias
    };

    // Definir novos cookies seguros
    res.cookie('accessToken', tokens.accessToken, cookieOptions);
    res.cookie('refreshToken', tokens.refreshToken, refreshCookieOptions);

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
      // Manter tokens no JSON temporariamente para compatibilidade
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

    // Limpar cookies seguros
    res.clearCookie('accessToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    });

    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    });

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